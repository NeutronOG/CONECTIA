import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { avisarA, escaparHtml } from '@/lib/telegram-avisos'

// Corre una vez al día (vercel.json). Avisa por Telegram los recordatorios que vencen hoy y
// los eventos del día. Marca lo enviado para no repetirlo aunque se llame dos veces.
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
)

const hoyEnMexico = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' })

// Misma regla que la página del calendario: N meses antes de la fecha del evento
function fechaRecordatorio(fecha: string, mesesAntes: number) {
  const d = new Date(`${fecha}T12:00:00`)
  d.setMonth(d.getMonth() - mesesAntes)
  return d.toLocaleDateString('en-CA')
}

const formatoFecha = (fecha: string) =>
  new Date(`${fecha}T12:00:00`).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

export async function GET(request: Request) {
  const secreto = process.env.CRON_SECRET
  if (secreto && request.headers.get('authorization') !== `Bearer ${secreto}`) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }

  const hoy = hoyEnMexico()
  const { data: eventos, error } = await supabaseAdmin
    .from('calendario')
    .select('id, asesor_email, titulo, fecha, hora, tipo, descripcion, meses_antes, aviso_recordatorio_at, aviso_dia_at')
    .gte('fecha', hoy)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  let enviados = 0
  for (const evento of eventos || []) {
    const detalle = `<b>${escaparHtml(evento.titulo)}</b>\n📅 ${formatoFecha(evento.fecha)} · ${String(evento.hora).slice(0, 5)}${evento.descripcion ? `\n${escaparHtml(evento.descripcion)}` : ''}`

    if (!evento.aviso_dia_at && evento.fecha === hoy) {
      enviados += await avisarA([evento.asesor_email], `🔔 <b>Hoy tienes:</b>\n${detalle}`)
      await supabaseAdmin.from('calendario').update({ aviso_dia_at: new Date().toISOString() }).eq('id', evento.id)
      continue
    }

    if (!evento.aviso_recordatorio_at && evento.meses_antes > 0 && fechaRecordatorio(evento.fecha, evento.meses_antes) <= hoy) {
      const meses = evento.meses_antes === 1 ? '1 mes' : `${evento.meses_antes} meses`
      enviados += await avisarA([evento.asesor_email], `⏰ <b>Recordatorio (${meses} antes):</b>\n${detalle}`)
      await supabaseAdmin.from('calendario').update({ aviso_recordatorio_at: new Date().toISOString() }).eq('id', evento.id)
    }
  }

  return NextResponse.json({ revisados: eventos?.length ?? 0, enviados })
}

import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { CARPETA_FOTOS_PROPIETARIO, MAX_FOTOS_PROPIETARIO } from '@/lib/solicitudes-propietario'
import { avisarA, correosDelEquipo, escaparHtml } from '@/lib/telegram-avisos'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
)

const texto = (value: unknown, max = 300) => typeof value === 'string' ? value.trim().slice(0, max) : ''

// Registro público de propietarios: se guarda en Supabase y avisa al equipo por Telegram.
export async function POST(request: Request) {
  try {
    const { datos, fotos } = await request.json()
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
      return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 })
    }
    const nombre = texto(datos.ownerName)
    const email = texto(datos.email).toLowerCase()
    const telefono = texto(datos.phone, 40)
    if (!nombre || !telefono || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Completa tu nombre, teléfono y correo.' }, { status: 400 })
    }
    if (JSON.stringify(datos).length > 50_000) return NextResponse.json({ error: 'La solicitud es demasiado grande.' }, { status: 413 })

    // Solo fotos subidas a la carpeta de solicitudes de nuestro bucket
    const prefijo = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/propiedades/${CARPETA_FOTOS_PROPIETARIO}/`
    const fotosValidas = (Array.isArray(fotos) ? fotos : [])
      .filter((url: unknown): url is string => typeof url === 'string' && url.startsWith(prefijo) && !url.includes('..'))
      .slice(0, MAX_FOTOS_PROPIETARIO)

    const { data, error } = await supabaseAdmin
      .from('solicitudes_propietario')
      .insert({
        nombre,
        email,
        telefono,
        ciudad: texto(datos.city, 120),
        estado: texto(datos.estado, 60),
        fotos: fotosValidas,
        datos: { ...datos, photoCount: fotosValidas.length },
      })
      .select('id')
      .single()
    if (error) {
      console.error('Error guardando solicitud de propietario:', error.message)
      return NextResponse.json({ error: 'No pudimos registrar tu propiedad. Intenta de nuevo en unos minutos.' }, { status: 503 })
    }

    const ubicacion = [texto(datos.neighborhood), texto(datos.city), texto(datos.estado)].filter(Boolean).join(', ')
    const base = process.env.NEXT_PUBLIC_APP_URL || 'https://www.conectiaprivado.space'
    await avisarA(correosDelEquipo(), [
      '🏠 <b>Nuevo registro de propietario</b>',
      `${escaparHtml(nombre)} · ${escaparHtml(telefono)} · ${escaparHtml(email)}`,
      [texto(datos.propertyType), texto(datos.tipoConsulta)].filter(Boolean).map(escaparHtml).join(' · '),
      ubicacion && `📍 ${escaparHtml(ubicacion)}`,
      texto(datos.askingPrice) && `💰 ${escaparHtml(texto(datos.askingPrice))}`,
      `📷 ${fotosValidas.length} foto${fotosValidas.length === 1 ? '' : 's'}`,
      `${base}/panel-admin/solicitudes`,
    ].filter(Boolean).join('\n')).catch(() => 0)

    return NextResponse.json({ id: data.id }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'No pudimos registrar tu propiedad.' }, { status: 400 })
  }
}

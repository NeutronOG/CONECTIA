import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { filaASolicitud } from '@/lib/solicitudes-propietario'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
)

const ESTADOS = ['pending', 'contacted', 'approved', 'rejected']

// El middleware limita /api/admin a administradores y super usuarios.
export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('solicitudes_propietario')
    .select('id, status, fotos, datos, created_at')
    .order('created_at', { ascending: false })
  if (error) return NextResponse.json({ error: error.message, migracionPendiente: error.code === 'PGRST205' }, { status: 500 })
  return NextResponse.json({ solicitudes: (data || []).map(filaASolicitud) })
}

export async function PATCH(request: Request) {
  try {
    const { id, status } = await request.json()
    if (typeof id !== 'string' || !ESTADOS.includes(status)) return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 })
    const { error } = await supabaseAdmin.from('solicitudes_propietario').update({ status }).eq('id', id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'No se pudo actualizar.' }, { status: 400 })
  }
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 })
  const { data } = await supabaseAdmin.from('solicitudes_propietario').select('fotos').eq('id', id).maybeSingle()
  const { error } = await supabaseAdmin.from('solicitudes_propietario').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const marca = '/storage/v1/object/public/propiedades/'
  const rutas = (data?.fotos || []).map((url: string) => url.split(marca)[1]).filter(Boolean)
  if (rutas.length) await supabaseAdmin.storage.from('propiedades').remove(rutas)
  return NextResponse.json({ success: true })
}

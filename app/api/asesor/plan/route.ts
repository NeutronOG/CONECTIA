import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { sesionActual } from '@/lib/sesion'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
)

// Activa el plan básico (gratuito) para el asesor de la sesión. Nunca baja un plan de pago.
export async function POST() {
  const sesion = await sesionActual()
  if (!sesion || sesion.role !== 'asesor') return NextResponse.json({ error: 'Solo los asesores pueden activar este plan.' }, { status: 403 })

  const { data: perfil } = await supabaseAdmin.from('usuarios').select('id, plan').ilike('email', sesion.email).maybeSingle()
  if (!perfil) return NextResponse.json({ error: 'No encontramos tu cuenta de asesor.' }, { status: 404 })
  if (perfil.plan) return NextResponse.json({ plan: perfil.plan })

  const { error } = await supabaseAdmin
    .from('usuarios')
    .update({ plan: 'core', updated_at: new Date().toISOString() })
    .eq('id', perfil.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ plan: 'core' })
}

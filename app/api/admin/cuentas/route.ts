import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { ROLES_ACTIVABLES } from '@/lib/cuentas'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
)

const COLUMNAS = 'id, email, nombre, telefono, role, activo, created_at'

// El middleware limita /api/admin a administradores y super usuarios (Lizzie).
export async function GET() {
  const { data, error } = await supabaseAdmin.from('usuarios').select(COLUMNAS).order('created_at', { ascending: false })
  if (error?.code === '42703') return NextResponse.json({ cuentas: [], migracionPendiente: true })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ cuentas: data || [] })
}

// PATCH { id, activo, role } → activa o desactiva una cuenta y le asigna su rol
export async function PATCH(request: Request) {
  try {
    const { id, activo, role } = await request.json()
    if (typeof id !== 'string' || typeof activo !== 'boolean') {
      return NextResponse.json({ error: 'Cuenta inválida.' }, { status: 400 })
    }
    if (!ROLES_ACTIVABLES.some(r => r.id === role)) return NextResponse.json({ error: 'Rol inválido.' }, { status: 400 })

    const { data: actual } = await supabaseAdmin.from('usuarios').select('role').eq('id', id).maybeSingle()
    if (!actual) return NextResponse.json({ error: 'La cuenta no existe.' }, { status: 404 })
    if (actual.role === 'admin') return NextResponse.json({ error: 'Las cuentas de administrador no se modifican aquí.' }, { status: 400 })

    const { data, error } = await supabaseAdmin
      .from('usuarios')
      .update({ activo, role, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select(COLUMNAS)
      .single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ cuenta: data })
  } catch {
    return NextResponse.json({ error: 'No se pudo actualizar la cuenta.' }, { status: 400 })
  }
}

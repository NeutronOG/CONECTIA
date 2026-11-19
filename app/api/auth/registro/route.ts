import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { MIN_PASSWORD } from '@/lib/cuentas'
import { usuarioInterno } from '@/lib/sesion'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
)

const texto = (value: unknown, max = 200) => typeof value === 'string' ? value.trim().slice(0, max) : ''

// Crea la cuenta inactiva: no abre sesión. Un administrador la activa desde Panel admin → Cuentas.
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const nombre = texto(body.nombre)
    const email = texto(body.email).toLowerCase()
    const telefono = texto(body.telefono, 40)
    const password = typeof body.password === 'string' ? body.password : ''

    if (!nombre || !telefono) return NextResponse.json({ error: 'Completa tu nombre y teléfono.' }, { status: 400 })
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: 'El correo no es válido.' }, { status: 400 })
    if (password.length < MIN_PASSWORD || password.length > 72) {
      return NextResponse.json({ error: `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.` }, { status: 400 })
    }
    if (body.aceptaLegal !== true) {
      return NextResponse.json({ error: 'Debes aceptar los Términos y Condiciones y el Aviso de Privacidad.' }, { status: 400 })
    }

    const yaExiste = NextResponse.json(
      { error: 'Ya existe una cuenta con este correo. Si aún no está activa, contacta a tu asesor.' },
      { status: 409 },
    )
    if (usuarioInterno(email)) return yaExiste

    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { nombre },
    })
    if (error || !data.user) {
      if (error?.status === 422 || /already/i.test(error?.message ?? '')) return yaExiste
      return NextResponse.json({ error: 'No se pudo crear la cuenta.' }, { status: 500 })
    }

    const { error: perfilError } = await supabaseAdmin
      .from('usuarios')
      .insert({ id: data.user.id, email, nombre, telefono, role: 'cliente', activo: false })
    if (perfilError) {
      // Sin perfil inactivo la cuenta no debe existir
      await supabaseAdmin.auth.admin.deleteUser(data.user.id)
      console.error('Error creando perfil de registro:', perfilError.message)
      return NextResponse.json({ error: 'El registro no está disponible por ahora. Intenta más tarde.' }, { status: 503 })
    }

    return NextResponse.json({ success: true }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'No se pudo crear la cuenta.' }, { status: 400 })
  }
}

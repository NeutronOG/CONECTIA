import { randomBytes } from 'crypto'
import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { CARPETA_FOTOS_PROPIETARIO } from '@/lib/solicitudes-propietario'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
)

const EXTENSIONES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic' }

// Público con límite por IP: el propietario aún no tiene cuenta. Solo imágenes y solo en su carpeta.
export async function POST(request: Request) {
  try {
    const { contentType } = await request.json()
    const extension = EXTENSIONES[contentType as string]
    if (!extension) return NextResponse.json({ error: 'Solo se aceptan fotos JPG, PNG, WebP o HEIC.' }, { status: 400 })

    const fecha = new Date().toISOString().slice(0, 10)
    const path = `${CARPETA_FOTOS_PROPIETARIO}/${fecha}/${randomBytes(12).toString('hex')}.${extension}`
    const { data, error } = await supabaseAdmin.storage.from('propiedades').createSignedUploadUrl(path)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    const { data: publica } = supabaseAdmin.storage.from('propiedades').getPublicUrl(path)
    return NextResponse.json({ path: data.path, token: data.token, url: publica.publicUrl })
  } catch {
    return NextResponse.json({ error: 'No se pudo preparar la foto.' }, { status: 400 })
  }
}

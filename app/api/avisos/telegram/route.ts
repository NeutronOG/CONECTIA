import { NextResponse } from 'next/server'
import { sesionActual } from '@/lib/sesion'
import { crearVinculo, desvincular, estaVinculado, nombreDelBot } from '@/lib/telegram-avisos'

// GET → estado del vínculo · POST → liga para vincular · DELETE → dejar de recibir avisos
export async function GET() {
  const sesion = await sesionActual()
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const bot = await nombreDelBot()
  if (!bot) return NextResponse.json({ disponible: false, vinculado: false })
  try {
    return NextResponse.json({ disponible: true, vinculado: await estaVinculado(sesion.email) })
  } catch {
    return NextResponse.json({ disponible: false, vinculado: false })
  }
}

export async function POST() {
  const sesion = await sesionActual()
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const bot = await nombreDelBot()
  if (!bot) return NextResponse.json({ error: 'El bot de Telegram no está configurado.' }, { status: 503 })
  const token = await crearVinculo(sesion.email)
  if (!token) return NextResponse.json({ error: 'No se pudo preparar el vínculo. Intenta de nuevo.' }, { status: 500 })
  return NextResponse.json({ url: `https://t.me/${bot}?start=${token}` })
}

export async function DELETE() {
  const sesion = await sesionActual()
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  await desvincular(sesion.email)
  return NextResponse.json({ success: true })
}

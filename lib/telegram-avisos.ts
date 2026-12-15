import { randomBytes } from 'crypto'
import { createClient } from '@supabase/supabase-js'
import { SUPER_USER_EMAILS } from '@/lib/super-users'
import { users as internalUsers } from '@/data/internal-users'

// Avisos de la plataforma por Telegram (recordatorios del calendario, registros de propietarios).
// Cada persona vincula su chat una vez desde su panel; sin vínculo no recibe nada.

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
)

const api = () => `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}`
const VIGENCIA_VINCULO_MS = 30 * 60 * 1000

export const escaparHtml = (texto: string) => texto.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!))

let usuarioBot: string | null = null

/** Usuario del bot (sin @), o null si el token no es válido. */
export async function nombreDelBot() {
  if (usuarioBot) return usuarioBot
  if (!process.env.TELEGRAM_BOT_TOKEN) return null
  const res = await fetch(`${api()}/getMe`, { cache: 'no-store' }).catch(() => null)
  const data = res?.ok ? await res.json() : null
  usuarioBot = data?.result?.username ?? null
  return usuarioBot
}

export async function enviarTelegram(chatId: string, texto: string) {
  const res = await fetch(`${api()}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: texto, parse_mode: 'HTML', disable_web_page_preview: true }),
  }).catch(() => null)
  return Boolean(res?.ok)
}

/** Manda el aviso a cada correo con Telegram vinculado. Devuelve a cuántos llegó. */
export async function avisarA(emails: string[], texto: string) {
  const unicos = [...new Set(emails.map(e => e.toLowerCase()))]
  if (!unicos.length) return 0
  const { data } = await supabaseAdmin.from('telegram_avisos').select('chat_id').in('email', unicos)
  const resultados = await Promise.all((data || []).map(fila => enviarTelegram(fila.chat_id, texto)))
  return resultados.filter(Boolean).length
}

/** Administradores y super usuarios: reciben los registros de propietarios. */
export const correosDelEquipo = () => [
  ...SUPER_USER_EMAILS,
  ...internalUsers.filter(u => u.role === 'admin').map(u => u.email),
]

export async function estaVinculado(email: string) {
  const { data } = await supabaseAdmin.from('telegram_avisos').select('email').eq('email', email).maybeSingle()
  return Boolean(data)
}

export async function crearVinculo(email: string) {
  const token = randomBytes(18).toString('base64url')
  const { error } = await supabaseAdmin
    .from('telegram_vinculos')
    .insert({ token, email, expira_at: new Date(Date.now() + VIGENCIA_VINCULO_MS).toISOString() })
  return error ? null : token
}

export async function desvincular(email: string) {
  await supabaseAdmin.from('telegram_avisos').delete().eq('email', email)
}

/** El bot recibe "/start <token>": guarda el chat para el correo dueño del token. */
export async function completarVinculo(token: string, chatId: string) {
  const { data } = await supabaseAdmin.from('telegram_vinculos').select('email, expira_at').eq('token', token).maybeSingle()
  await supabaseAdmin.from('telegram_vinculos').delete().eq('token', token)
  if (!data || Date.parse(data.expira_at) < Date.now()) return null
  const { error } = await supabaseAdmin
    .from('telegram_avisos')
    .upsert({ email: data.email, chat_id: chatId, vinculado_at: new Date().toISOString() })
  return error ? null : data.email as string
}

// Ubica en el mapa las propiedades que aún no tienen coordenadas, a partir de su dirección.
// Uso: node scripts/geocodificar-propiedades.mjs            (solo muestra lo que haría)
//      node scripts/geocodificar-propiedades.mjs --guardar  (guarda latitud y longitud)
// Requiere la migración 20261129_pendientes_reunion.sql. Respeta el límite de OpenStreetMap (1 consulta/s).
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const env = Object.fromEntries(readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
  .split('\n').filter(l => /^[A-Z_]+=/.test(l))
  .map(l => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')] }))
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
const guardar = process.argv.includes('--guardar')
const esperar = ms => new Promise(r => setTimeout(r, ms))

async function buscar(consulta) {
  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.search = new URLSearchParams({ q: consulta, format: 'json', limit: '1', countrycodes: 'mx' })
  const res = await fetch(url, { headers: { 'User-Agent': 'CONECTIA/1.0 (https://www.conectiaprivado.space)', 'Accept-Language': 'es' } })
  await esperar(1100)
  if (!res.ok) return null
  const [r] = await res.json()
  return r ? { latitud: Number(r.lat), longitud: Number(r.lon) } : null
}

const { data, error } = await supabase.from('propiedades').select('id, titulo, ubicacion, colonia, ciudad, estado').is('latitud', null)
if (error) { console.error('Error:', error.message); process.exit(1) }
console.log(`${data.length} propiedades sin ubicación${guardar ? '' : ' (modo prueba: no se guarda nada)'}`)

let ubicadas = 0
for (const p of data) {
  const partes = [p.ubicacion, p.colonia, p.ciudad, p.estado].filter(Boolean)
  // Intenta la dirección completa y, si no la encuentra, solo colonia y ciudad
  const punto = await buscar(partes.join(', ')) || (p.colonia && p.ciudad ? await buscar([p.colonia, p.ciudad, p.estado].filter(Boolean).join(', ')) : null)
  if (!punto) { console.log(`  sin resultado  #${p.id} ${p.titulo}`); continue }
  ubicadas++
  console.log(`  ok  #${p.id} ${p.titulo} → ${punto.latitud.toFixed(5)}, ${punto.longitud.toFixed(5)}`)
  if (guardar) await supabase.from('propiedades').update(punto).eq('id', p.id)
}
console.log(`${ubicadas} de ${data.length} ubicadas${guardar ? ' y guardadas' : ''}.`)

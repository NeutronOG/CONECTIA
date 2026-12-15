import { NextResponse } from 'next/server'

// Convierte una dirección en coordenadas con OpenStreetMap (Nominatim).
// Su política pide identificarse y no pasar de 1 consulta por segundo; el middleware limita por IP.
export async function POST(request: Request) {
  try {
    const { direccion } = await request.json()
    const consulta = typeof direccion === 'string' ? direccion.trim().slice(0, 300) : ''
    if (consulta.length < 4) return NextResponse.json({ error: 'Escribe la dirección completa.' }, { status: 400 })

    const url = new URL('https://nominatim.openstreetmap.org/search')
    url.searchParams.set('q', consulta)
    url.searchParams.set('format', 'json')
    url.searchParams.set('limit', '1')
    url.searchParams.set('countrycodes', 'mx')

    const res = await fetch(url, {
      headers: { 'User-Agent': 'CONECTIA/1.0 (https://www.conectiaprivado.space)', 'Accept-Language': 'es' },
      cache: 'no-store',
    })
    if (!res.ok) return NextResponse.json({ error: 'El servicio de mapas no respondió. Marca el punto tocando el mapa.' }, { status: 502 })
    const [resultado] = await res.json()
    if (!resultado) return NextResponse.json({ error: 'No encontramos esa dirección. Marca el punto tocando el mapa.' }, { status: 404 })

    return NextResponse.json({ latitud: Number(resultado.lat), longitud: Number(resultado.lon) })
  } catch {
    return NextResponse.json({ error: 'No se pudo ubicar la dirección.' }, { status: 400 })
  }
}

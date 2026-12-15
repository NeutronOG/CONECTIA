'use client'

import dynamic from 'next/dynamic'
import { useState } from 'react'
import { Loader2, MapPin } from 'lucide-react'
import type { PuntoMapa } from './mapa-base'

export type { PuntoMapa }

// Leaflet usa window: el mapa solo se carga en el navegador
export const Mapa = dynamic(() => import('./mapa-base'), {
  ssr: false,
  loading: () => <div className="h-full min-h-48 w-full animate-pulse bg-[#17313A]/10" />,
})

export async function buscarDireccion(direccion: string) {
  const res = await fetch('/api/geocode', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ direccion }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'No se encontró la dirección')
  return data as { latitud: number; longitud: number }
}

interface SelectorProps {
  latitud?: number
  longitud?: number
  /** Dirección armada con los campos del formulario para ubicarla en el mapa. */
  direccion: string
  onCambio: (latitud: number | undefined, longitud: number | undefined) => void
  className?: string
}

/** Selector de ubicación: busca la dirección o toca el mapa / arrastra el marcador. */
export function SelectorUbicacion({ latitud, longitud, direccion, onCambio, className = '' }: SelectorProps) {
  const [buscando, setBuscando] = useState(false)
  const [error, setError] = useState('')
  const tienePunto = latitud !== undefined && longitud !== undefined

  const ubicar = async () => {
    if (!direccion.trim()) { setError('Escribe primero la dirección, ciudad y estado.'); return }
    setBuscando(true); setError('')
    try {
      const punto = await buscarDireccion(direccion)
      onCambio(punto.latitud, punto.longitud)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se encontró la dirección')
    } finally {
      setBuscando(false)
    }
  }

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={ubicar}
          disabled={buscando}
          className="inline-flex items-center gap-2 rounded-xl border border-[#17313A]/20 dark:border-white/20 px-3 py-2 text-sm font-semibold text-[#17313A] dark:text-white hover:bg-[#17313A]/5 dark:hover:bg-white/10 disabled:opacity-50"
        >
          {buscando ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
          Ubicar dirección en el mapa
        </button>
        {tienePunto && (
          <button type="button" onClick={() => onCambio(undefined, undefined)} className="text-xs font-semibold text-[#4A4F57] dark:text-[#B0ACA6] underline">
            Quitar ubicación
          </button>
        )}
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
      <div className="overflow-hidden rounded-xl border border-[#17313A]/15 dark:border-white/10" style={{ height: 280 }}>
        <Mapa
          altura={280}
          puntos={tienePunto ? [{ id: 'seleccion', latitud: latitud!, longitud: longitud! }] : []}
          onSeleccionar={(lat, lng) => onCambio(Number(lat.toFixed(6)), Number(lng.toFixed(6)))}
        />
      </div>
      <p className="text-xs text-[#4A4F57] dark:text-[#B0ACA6]">
        {tienePunto ? 'Arrastra el marcador o toca el mapa para ajustar el punto exacto.' : 'Toca el mapa para marcar dónde está la propiedad.'}
      </p>
    </div>
  )
}

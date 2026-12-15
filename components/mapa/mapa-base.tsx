'use client'

import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { useEffect } from 'react'

export interface PuntoMapa {
  id: string | number
  latitud: number
  longitud: number
  titulo?: string
  detalle?: string
  href?: string
}

// León, Guanajuato: centro por defecto cuando no hay coordenadas
export const CENTRO_DEFECTO: [number, number] = [21.1221, -101.6823]

// Ícono propio: los íconos por defecto de Leaflet no cargan con el bundler de Next
const icono = L.divIcon({
  className: '',
  html: '<span style="display:block;width:22px;height:22px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#17313A;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 22],
  popupAnchor: [0, -22],
})

const escapar = (texto: string) => texto.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

function Encuadre({ puntos }: { puntos: PuntoMapa[] }) {
  const map = useMap()
  useEffect(() => {
    if (puntos.length === 1) map.setView([puntos[0].latitud, puntos[0].longitud], 15)
    else if (puntos.length > 1) map.fitBounds(L.latLngBounds(puntos.map(p => [p.latitud, p.longitud])), { padding: [40, 40], maxZoom: 15 })
  }, [map, puntos])
  return null
}

function AlHacerClic({ onClic }: { onClic: (latitud: number, longitud: number) => void }) {
  useMapEvents({ click: e => onClic(e.latlng.lat, e.latlng.lng) })
  return null
}

interface Props {
  puntos: PuntoMapa[]
  altura?: number
  /** Si se indica, un clic en el mapa coloca el punto y el marcador se puede arrastrar. */
  onSeleccionar?: (latitud: number, longitud: number) => void
}

export default function MapaBase({ puntos, altura = 384, onSeleccionar }: Props) {
  return (
    <MapContainer
      center={puntos[0] ? [puntos[0].latitud, puntos[0].longitud] : CENTRO_DEFECTO}
      zoom={puntos.length ? 14 : 12}
      scrollWheelZoom={false}
      style={{ height: altura, width: '100%', zIndex: 0 }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Encuadre puntos={puntos} />
      {onSeleccionar && <AlHacerClic onClic={onSeleccionar} />}
      {puntos.map(punto => (
        <Marker
          key={punto.id}
          position={[punto.latitud, punto.longitud]}
          icon={icono}
          draggable={Boolean(onSeleccionar)}
          eventHandlers={onSeleccionar ? { dragend: e => { const { lat, lng } = (e.target as L.Marker).getLatLng(); onSeleccionar(lat, lng) } } : undefined}
        >
          {punto.titulo && (
            <Popup>
              <span dangerouslySetInnerHTML={{ __html: `<b>${escapar(punto.titulo)}</b>${punto.detalle ? `<br/>${escapar(punto.detalle)}` : ''}${punto.href ? `<br/><a href="${escapar(punto.href)}">Ver propiedad</a>` : ''}` }} />
            </Popup>
          )}
        </Marker>
      ))}
    </MapContainer>
  )
}

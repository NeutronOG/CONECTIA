import type { OwnerSubmission } from '@/lib/owner-submissions-storage'

export const CARPETA_FOTOS_PROPIETARIO = 'solicitudes-propietario'
export const MAX_FOTOS_PROPIETARIO = 20

export interface FilaSolicitudPropietario {
  id: string
  status: OwnerSubmission['status']
  fotos: string[]
  datos: Partial<OwnerSubmission>
  created_at: string
}

/** Fila de Supabase → el formato que ya usa la pantalla de solicitudes. */
export const filaASolicitud = (fila: FilaSolicitudPropietario): OwnerSubmission & { fotos: string[] } => ({
  ...(fila.datos as OwnerSubmission),
  amenities: fila.datos.amenities || [],
  id: fila.id,
  status: fila.status,
  submittedAt: fila.created_at,
  photoCount: fila.fotos.length,
  fotos: fila.fotos,
})

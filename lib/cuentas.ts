// Roles que se pueden asignar al activar una cuenta registrada. Admin nunca.
export const ROLES_ACTIVABLES = [
  { id: 'cliente', titulo: 'Cliente' },
  { id: 'asesor', titulo: 'Asesor' },
  { id: 'propietario', titulo: 'Propietario' },
  { id: 'empresa', titulo: 'Empresa' },
] as const

export type RolActivable = typeof ROLES_ACTIVABLES[number]['id']

export const MENSAJE_CUENTA_PENDIENTE = 'Tu cuenta aún no está activa. Contacta a tu asesor para activarla.'
export const MIN_PASSWORD = 8

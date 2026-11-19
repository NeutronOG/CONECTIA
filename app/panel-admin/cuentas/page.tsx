'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ArrowLeft, CheckCircle2, Search, UserCheck, UserX, Users } from 'lucide-react'
import { useAuth } from '@/contexts/auth-context'
import { isSuperUser } from '@/lib/super-users'
import { ROLES_ACTIVABLES, type RolActivable } from '@/lib/cuentas'

interface Cuenta {
  id: string
  email: string
  nombre: string | null
  telefono: string | null
  role: string
  activo: boolean
  created_at: string
}

type Filtro = 'pendientes' | 'activas'

const formatFecha = (value: string) =>
  new Date(value).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })

const rolActivable = (role: string): RolActivable =>
  ROLES_ACTIVABLES.some(r => r.id === role) ? role as RolActivable : 'cliente'

export default function CuentasPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const router = useRouter()
  const [cuentas, setCuentas] = useState<Cuenta[]>([])
  const [cargando, setCargando] = useState(true)
  const [migracionPendiente, setMigracionPendiente] = useState(false)
  const [filtro, setFiltro] = useState<Filtro>('pendientes')
  const [busqueda, setBusqueda] = useState('')
  const [roles, setRoles] = useState<Record<string, RolActivable>>({})
  const [guardandoId, setGuardandoId] = useState<string | null>(null)

  const backHref = user?.role === 'admin' ? '/panel-admin' : '/panel-asesor'

  useEffect(() => {
    if (authLoading) return
    if (!isAuthenticated || !isSuperUser(user)) {
      router.push('/login')
      return
    }
    cargarCuentas()
  }, [user, isAuthenticated, authLoading, router])

  const cargarCuentas = async () => {
    setCargando(true)
    try {
      const res = await fetch('/api/admin/cuentas')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setCuentas(data.cuentas || [])
      setMigracionPendiente(Boolean(data.migracionPendiente))
    } catch (error) {
      toast.error(error instanceof Error ? `Error cargando cuentas: ${error.message}` : 'Error cargando cuentas')
    } finally {
      setCargando(false)
    }
  }

  const cambiarEstado = async (cuenta: Cuenta, activo: boolean) => {
    const role = roles[cuenta.id] ?? rolActivable(cuenta.role)
    if (!activo && !confirm(`¿Desactivar la cuenta de ${cuenta.nombre || cuenta.email}? Ya no podrá iniciar sesión.`)) return
    setGuardandoId(cuenta.id)
    try {
      const res = await fetch('/api/admin/cuentas', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: cuenta.id, activo, role }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setCuentas(prev => prev.map(c => c.id === cuenta.id ? data.cuenta : c))
      toast.success(activo ? `Cuenta de ${cuenta.nombre || cuenta.email} activada` : 'Cuenta desactivada')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo actualizar la cuenta')
    } finally {
      setGuardandoId(null)
    }
  }

  if (!user) return null

  const pendientes = cuentas.filter(c => !c.activo)
  const activas = cuentas.filter(c => c.activo && c.role !== 'admin')
  const termino = busqueda.trim().toLowerCase()
  const visibles = (filtro === 'pendientes' ? pendientes : activas)
    .filter(c => !termino || [c.nombre, c.email, c.telefono].some(v => v?.toLowerCase().includes(termino)))

  return (
    <div className="min-h-screen bg-[#0F2027] text-[#EAE4DD] p-4 sm:p-6 lg:p-8 relative overflow-hidden">
      <div className="fixed top-0 right-0 w-[500px] h-[500px] bg-[var(--conectia-arcilla)]/5 rounded-full blur-[150px] pointer-events-none" />
      <div className="fixed bottom-0 left-0 w-[400px] h-[400px] bg-[#17313A]/60 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-5xl mx-auto relative z-10">
        <div className="mb-8">
          <button
            onClick={() => router.push(backHref)}
            className="flex items-center gap-2 text-[#B0ACA6] hover:text-white text-sm font-medium mb-3 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver al Panel
          </button>
          <h1 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[var(--conectia-arcilla)]/10 flex items-center justify-center border border-[var(--conectia-arcilla)]/20">
              <Users className="w-5 h-5 text-[var(--conectia-arcilla)]" />
            </span>
            Cuentas
          </h1>
          <p className="text-sm text-[#B0ACA6] mt-1">Las cuentas creadas desde el registro no entran hasta que las actives.</p>
        </div>

        {migracionPendiente && (
          <div className="mb-6 rounded-2xl border border-orange-500/30 bg-orange-500/10 p-4 text-sm text-orange-300">
            Falta correr la migración <b>20261118_cuentas_por_activar.sql</b> en Supabase para administrar cuentas.
          </div>
        )}

        <div className="bg-white/[0.03] rounded-2xl border border-white/10 overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-white/10 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <div role="tablist" aria-label="Estado de las cuentas" className="flex gap-1">
              {([['pendientes', 'Por activar', pendientes.length], ['activas', 'Activas', activas.length]] as const).map(([id, titulo, total]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={filtro === id}
                  onClick={() => setFiltro(id)}
                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${filtro === id ? 'bg-[var(--conectia-arcilla)]/15 text-[var(--conectia-arcilla)]' : 'text-[#B0ACA6] hover:text-white hover:bg-white/5'}`}
                >
                  {titulo} <span className="ml-1 text-xs opacity-70">{total}</span>
                </button>
              ))}
            </div>
            <label className="relative sm:w-72">
              <span className="sr-only">Buscar cuenta</span>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#B0ACA6]" />
              <input
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                placeholder="Buscar por nombre, correo o teléfono"
                className="w-full rounded-xl bg-[#0F2027] border border-white/10 pl-9 pr-3 py-2 text-sm text-white placeholder:text-[#4A4F57] focus:outline-none focus:border-[var(--conectia-arcilla)]/50"
              />
            </label>
          </div>

          {cargando ? (
            <p className="py-12 text-center text-sm text-[#B0ACA6]">Cargando cuentas...</p>
          ) : visibles.length === 0 ? (
            <div className="py-12 text-center">
              <CheckCircle2 className="h-10 w-10 mx-auto text-[#4A4F57] mb-3" />
              <p className="text-sm text-[#B0ACA6]">{filtro === 'pendientes' ? 'No hay cuentas por activar.' : 'No hay cuentas activas que coincidan.'}</p>
            </div>
          ) : (
            <ul className="divide-y divide-white/10">
              {visibles.map(cuenta => {
                const role = roles[cuenta.id] ?? rolActivable(cuenta.role)
                const guardando = guardandoId === cuenta.id
                return (
                  <li key={cuenta.id} className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-white truncate">{cuenta.nombre || 'Sin nombre'}</p>
                      <p className="text-sm text-[#B0ACA6] truncate">{[cuenta.email, cuenta.telefono].filter(Boolean).join(' · ')}</p>
                      <p className="text-xs text-[#4A4F57] mt-0.5">Registrada el {formatFecha(cuenta.created_at)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="sr-only" htmlFor={`rol-${cuenta.id}`}>Rol de {cuenta.nombre || cuenta.email}</label>
                      <select
                        id={`rol-${cuenta.id}`}
                        value={role}
                        disabled={guardando}
                        onChange={e => setRoles(prev => ({ ...prev, [cuenta.id]: e.target.value as RolActivable }))}
                        className="rounded-xl bg-[#0F2027] border border-white/10 px-3 py-2 text-sm text-white focus:outline-none focus:border-[var(--conectia-arcilla)]/50 cursor-pointer"
                      >
                        {ROLES_ACTIVABLES.map(r => <option key={r.id} value={r.id}>{r.titulo}</option>)}
                      </select>
                      {cuenta.activo ? (
                        <>
                          {role !== rolActivable(cuenta.role) && (
                            <button
                              type="button"
                              disabled={guardando}
                              onClick={() => cambiarEstado(cuenta, true)}
                              className="px-3 py-2 rounded-xl text-sm font-semibold bg-[var(--conectia-arcilla)] text-[#0F2027] disabled:opacity-50"
                            >
                              Guardar rol
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={guardando}
                            onClick={() => cambiarEstado(cuenta, false)}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold text-red-400 border border-red-500/30 hover:bg-red-500/10 disabled:opacity-50 transition-colors"
                          >
                            <UserX className="h-4 w-4" /> Desactivar
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={guardando}
                          onClick={() => cambiarEstado(cuenta, true)}
                          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold bg-green-600 text-white hover:bg-green-500 disabled:opacity-50 transition-colors"
                        >
                          <UserCheck className="h-4 w-4" /> {guardando ? 'Activando...' : 'Activar'}
                        </button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

'use client'

import React, { createContext, useContext, useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase/client'
import { users as mockUsers } from '@/data/internal-users'
import { logAudit } from '@/lib/audit-log'
import { MENSAJE_CUENTA_PENDIENTE } from '@/lib/cuentas'
import type { Session } from '@supabase/supabase-js'

interface User {
  id: string
  email: string
  nombre?: string
  role: 'admin' | 'propietario' | 'asesor' | 'fotografo' | 'cliente' | 'broker' | 'empresa'
  telefono?: string
  avatar?: string
  propiedadId?: number
  plan?: 'core' | 'elite' | 'team-core' | 'team-elite'
}

interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<User | null>
  signup: (email: string, password: string, userData: Partial<User> & { aceptaLegal?: boolean }) => Promise<void>
  logout: () => Promise<void>
  isAuthenticated: boolean
  loading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const MOCK_USER_STORAGE_KEY = 'conectia_mock_user'

class CuentaPendienteError extends Error {}

function isAbortLikeError(error: unknown) {
  if (!error || typeof error !== 'object') return false

  const candidate = error as {
    name?: string
    message?: string
    details?: string
    code?: string
  }

  const normalizedMessage = `${candidate.message ?? ''} ${candidate.details ?? ''}`.toLowerCase()

  return (
    candidate.name === 'AbortError' ||
    normalizedMessage.includes('aborted') ||
    normalizedMessage.includes('lock broken by another request')
  )
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const profileRequestIdRef = useRef(0)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true

    // Verificar sesión activa al cargar
    checkUser()

    // Escuchar cambios de autenticación
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'TOKEN_REFRESHED') {
        if (mountedRef.current) {
          setLoading(false)
        }
        return
      }

      // Con sesión, el perfil lo cargan checkUser (al abrir) y login(): si aquí también se
      // validara, dos verificaciones en paralelo se pisarían al cerrar una cuenta sin activar.
      if (session?.user) return

      // Solo limpiar si no hay mock user guardado
      const savedMockUser = localStorage.getItem(MOCK_USER_STORAGE_KEY)
      if (!savedMockUser) {
        setUser(null)
      }
      if (mountedRef.current) {
        setLoading(false)
      }
    })

    return () => {
      mountedRef.current = false
      subscription.unsubscribe()
    }
  }, [])

  const checkUser = async () => {
    try {
      // Primero verificar si hay un mock user guardado
      const savedMockUser = localStorage.getItem(MOCK_USER_STORAGE_KEY)
      if (savedMockUser) {
        try {
          const parsedUser = JSON.parse(savedMockUser) as User
          setUser(parsedUser)
          setLoading(false)
          // Sin cookie válida en el servidor el usuario debe volver a entrar.
          // La API ya rechaza sin cookie; esto solo regresa la pantalla al login.
          fetch('/api/auth/sesion').then(sesion => {
            if (sesion.status !== 401 || !mountedRef.current) return
            localStorage.removeItem(MOCK_USER_STORAGE_KEY)
            setUser(null)
          }).catch(() => {})
          return
        } catch {
          localStorage.removeItem(MOCK_USER_STORAGE_KEY)
        }
      }

      // Si no hay mock user, verificar sesión de Supabase
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.user) await cargarSesionSupabase(session)
    } catch (error) {
      if (!isAbortLikeError(error) && !(error instanceof CuentaPendienteError)) {
        console.error('Error checking user:', error)
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false)
      }
    }
  }

  // Las cuentas de Supabase Auth abren la cookie que valida la API y reciben su perfil del
  // servidor; si la cuenta no está activa se cierra la sesión.
  const cargarSesionSupabase = async (session: Session): Promise<User> => {
    const requestId = ++profileRequestIdRef.current
    const res = await fetch('/api/auth/sesion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessToken: session.access_token }),
    })
    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
      await supabase.auth.signOut().catch(() => {})
      if (mountedRef.current) setUser(null)
      if (data.pendiente) throw new CuentaPendienteError(MENSAJE_CUENTA_PENDIENTE)
      throw new Error(res.status === 429 ? 'Demasiados intentos. Espera un minuto.' : 'Credenciales inválidas')
    }

    const perfil = data.perfil as User
    if (requestId === profileRequestIdRef.current && mountedRef.current) setUser(perfil)
    return perfil
  }

  // Crea la cuenta inactiva; no inicia sesión hasta que la activen.
  const signup = async (email: string, password: string, userData: Partial<User> & { aceptaLegal?: boolean }) => {
    const res = await fetch('/api/auth/registro', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, nombre: userData.nombre, telefono: userData.telefono, aceptaLegal: userData.aceptaLegal }),
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new Error(res.status === 429 ? 'Demasiados intentos. Espera un minuto.' : data.error || 'Error al crear la cuenta')
    }
  }

  const login = async (email: string, password: string): Promise<User | null> => {
    try {
      // Primero intentar con usuarios mock (para desarrollo/pruebas)
      const mockUser = mockUsers.find(u => u.email === email)
      
      if (mockUser) {
        // Verificar contraseña mock
        const res = await fetch('/api/auth/sesion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        })

        if (res.ok) {
          const { userId } = await res.json()
          const realUserId = userId || mockUser.id

          const userData: User = {
            id: realUserId,
            email: mockUser.email,
            nombre: mockUser.nombre,
            role: mockUser.role as User['role'],
            telefono: mockUser.telefono,
            avatar: mockUser.avatar,
            propiedadId: mockUser.propiedadId,
            plan: (mockUser as any).plan || undefined,
          }
          setUser(userData)
          
          // Registrar login en auditoría (especialmente para Ari)
          logAudit(
            { id: userData.id, email: userData.email, nombre: userData.nombre || userData.email },
            'login',
            'usuario',
            userData.id,
            userData.nombre || userData.email,
            { role: userData.role, esEditor: (mockUser as any).esEditorPrincipal || false }
          )
          
          try {
            localStorage.setItem(MOCK_USER_STORAGE_KEY, JSON.stringify(userData))
          } catch (e) {
            // Si localStorage está lleno, limpiar y reintentar
            console.warn('localStorage lleno, limpiando...')
            localStorage.clear()
            try {
              localStorage.setItem(MOCK_USER_STORAGE_KEY, JSON.stringify(userData))
            } catch (e2) {
              console.error('No se pudo guardar usuario en localStorage:', e2)
            }
          }
          return userData
        } else {
          // Si es usuario mock pero contraseña incorrecta, NO intentar con Supabase
          throw new Error(res.status === 429 ? 'Demasiados intentos. Espera un minuto.' : 'Contraseña incorrecta')
        }
      }

      // Solo intentar con Supabase si NO es un usuario mock
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        console.error('Supabase auth error:', error)
        throw new Error('Credenciales inválidas')
      }

      if (!data.user) {
        throw new Error('No se pudo iniciar sesión')
      }

      if (!data.session) throw new Error('No se pudo iniciar sesión')
      return await cargarSesionSupabase(data.session)
    } catch (error: any) {
      console.error('Error en login:', error)
      throw new Error(error.message || 'Credenciales inválidas')
    }
  }

  const logout = async () => {
    try {
      // Registrar logout en auditoría antes de limpiar
      if (user) {
        logAudit(
          { id: user.id, email: user.email, nombre: user.nombre || user.email },
          'logout',
          'usuario',
          user.id,
          user.nombre || user.email,
          { role: user.role }
        )
      }
      
      await fetch('/api/auth/sesion', { method: 'DELETE' }).catch(() => {})

      // Limpiar mock user de localStorage
      localStorage.removeItem(MOCK_USER_STORAGE_KEY)
      setUser(null)
      try {
        await supabase.auth.signOut()
      } catch {
        // Ignorar errores de signOut (puede no haber sesión real)
      }
    } catch (error: any) {
      console.error('Error en logout:', error)
      // Forzar limpieza aunque falle
      localStorage.removeItem(MOCK_USER_STORAGE_KEY)
      setUser(null)
    }
  }

  return (
    <AuthContext.Provider value={{
      user,
      login,
      signup,
      logout,
      isAuthenticated: !!user,
      loading
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

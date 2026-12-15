'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { BellRing, Send } from 'lucide-react'

type Estado = { disponible: boolean; vinculado: boolean } | null

/** Vincula el Telegram de la persona para recibir avisos de la plataforma. */
export function AvisosTelegram({ descripcion, className = '' }: { descripcion: string; className?: string }) {
  const [estado, setEstado] = useState<Estado>(null)
  const [esperando, setEsperando] = useState(false)

  const cargar = () =>
    fetch('/api/avisos/telegram')
      .then(res => res.ok ? res.json() : null)
      .then(data => data && setEstado(data))
      .catch(() => {})

  useEffect(() => { cargar() }, [])

  // Mientras la persona abre Telegram, revisa cada pocos segundos si ya quedó vinculada
  useEffect(() => {
    if (!esperando) return
    const intervalo = setInterval(cargar, 4000)
    const limite = setTimeout(() => setEsperando(false), 5 * 60 * 1000)
    return () => { clearInterval(intervalo); clearTimeout(limite) }
  }, [esperando])

  useEffect(() => {
    if (esperando && estado?.vinculado) { setEsperando(false); toast.success('Telegram vinculado. Ya recibirás tus avisos.') }
  }, [estado, esperando])

  const vincular = async () => {
    try {
      const res = await fetch('/api/avisos/telegram', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      window.open(data.url, '_blank', 'noopener,noreferrer')
      setEsperando(true)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo abrir Telegram')
    }
  }

  const desvincular = async () => {
    await fetch('/api/avisos/telegram', { method: 'DELETE' })
    setEstado(prev => prev && { ...prev, vinculado: false })
    toast.success('Ya no recibirás avisos por Telegram')
  }

  if (!estado) return null

  return (
    <div className={`flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border p-4 ${estado.vinculado ? 'border-green-500/30 bg-green-500/5' : 'border-[#17313A]/15 bg-white/60 dark:border-white/10 dark:bg-white/5'} ${className}`}>
      <BellRing className={`h-5 w-5 shrink-0 ${estado.vinculado ? 'text-green-600' : 'text-[#C36C48]'}`} />
      <div className="flex-1 text-sm">
        <p className="font-semibold text-[#17313A] dark:text-white">
          {!estado.disponible ? 'Avisos por Telegram no disponibles' : estado.vinculado ? 'Recibes avisos por Telegram' : 'Recibe avisos por Telegram'}
        </p>
        <p className="text-[#4A4F57] dark:text-[#B0ACA6]">
          {!estado.disponible ? 'El bot de Telegram de la plataforma no está configurado. Avisa al administrador.' : esperando ? 'Abre Telegram y toca "Iniciar"; esta pantalla se actualiza sola.' : descripcion}
        </p>
      </div>
      {estado.disponible && (estado.vinculado ? (
        <button type="button" onClick={desvincular} className="text-xs font-semibold text-[#4A4F57] dark:text-[#B0ACA6] underline">
          Dejar de recibir
        </button>
      ) : (
        <button type="button" onClick={vincular} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#17313A] px-4 py-2 text-sm font-bold text-white hover:bg-[#294952]">
          <Send className="h-4 w-4" /> Conectar Telegram
        </button>
      ))}
    </div>
  )
}

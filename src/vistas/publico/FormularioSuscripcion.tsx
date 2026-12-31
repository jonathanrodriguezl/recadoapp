'use client'

import { useId, useState, type FormEvent } from 'react'

interface Props {
  compacto?: boolean
  className?: string
}

export function FormularioSuscripcion({ compacto = false, className = '' }: Props) {
  const idInput = useId()
  const [correo, setCorreo] = useState('')
  const [estado, setEstado] = useState<'inicial' | 'enviando' | 'listo' | 'error'>('inicial')
  const [mensaje, setMensaje] = useState('')

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (estado === 'enviando') return
    setEstado('enviando')
    setMensaje('')

    try {
      const respuesta = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: correo }),
      })
      const datos = (await respuesta.json().catch(() => null)) as { error?: string } | null

      if (!respuesta.ok) throw new Error(datos?.error ?? 'No pudimos guardar tu correo.')

      setEstado('listo')
      setMensaje('Listo. Te llegarán las próximas reflexiones.')
      setCorreo('')
    } catch (error) {
      setEstado('error')
      setMensaje(error instanceof Error ? error.message : 'Algo falló. Intenta de nuevo.')
    }
  }

  return (
    <form onSubmit={enviar} className={`flex flex-wrap items-center gap-2 ${className}`}>
      <label htmlFor={idInput} className="sr-only">
        Tu correo
      </label>
      <input
        id={idInput}
        type="email"
        name="email"
        required
        autoComplete="email"
        value={correo}
        onChange={(e) => setCorreo(e.target.value)}
        placeholder="tu@correo.com"
        className={`rounded-full border border-borde bg-transparent outline-none placeholder:text-tenue/70 focus:border-tenue/60 ${
          compacto ? 'w-40 px-3 py-1.5 text-xs sm:w-48' : 'w-full px-4 py-2 text-sm sm:w-64'
        }`}
      />
      <button
        type="submit"
        disabled={estado === 'enviando'}
        className={`rounded-full bg-texto font-medium text-fondo transition-opacity hover:opacity-90 disabled:opacity-50 ${
          compacto ? 'px-3.5 py-1.5 text-xs' : 'px-4 py-2 text-sm'
        }`}
      >
        {estado === 'enviando' ? 'Enviando…' : 'Suscribirme'}
      </button>
      {mensaje && (
        <p
          role="status"
          className={`w-full text-xs ${estado === 'error' ? 'text-red-500' : 'text-tenue'}`}
        >
          {mensaje}
        </p>
      )}
    </form>
  )
}

'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { dibujarTarjeta } from '@/modelos/dibujarTarjeta'
import {
  FONDOS_TARJETA,
  FORMATOS_IMAGEN,
  FORMATO_POR_DEFECTO,
  nombreArchivoImagen,
  type FondoTarjeta,
  type FormatoImagen,
} from '@/modelos/imagenRedes'
import { IconoCheck } from './Iconos'

interface Props {
  titulo: string
  resumen: string
  autor: string
  autorFoto?: string
  sitioTitulo: string
  urlSitio: string
  slug: string
}

/** Genera en el navegador una tarjeta PNG editorial con título, resumen, autor y enlace al sitio. */
export function GeneradorImagen({
  titulo,
  resumen,
  autor,
  autorFoto,
  sitioTitulo,
  urlSitio,
  slug,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [formato, setFormato] = useState<FormatoImagen>(FORMATO_POR_DEFECTO)
  const [fondo, setFondo] = useState<FondoTarjeta>('negro')
  const [dibujando, setDibujando] = useState(true)
  const [descargada, setDescargada] = useState(false)
  const [error, setError] = useState('')

  const hostname = useMemo(() => {
    try {
      return new URL(urlSitio).hostname
    } catch {
      return urlSitio.replace(/^https?:\/\//i, '').replace(/\/+$/, '')
    }
  }, [urlSitio])

  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current)
    },
    [],
  )

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const control = new AbortController()
    let cancelado = false

    dibujarTarjeta(
      canvas,
      { formato, fondo, titulo, resumen, autor, autorFoto, sitioTitulo, hostname },
      control.signal,
    )
      .then(() => {
        if (cancelado) return
        setError('')
        setDibujando(false)
      })
      .catch(() => {
        if (cancelado) return
        setError('No se pudo dibujar la imagen. Probá con otro formato.')
        setDibujando(false)
      })

    return () => {
      cancelado = true
      control.abort()
    }
  }, [formato, fondo, titulo, resumen, autor, autorFoto, sitioTitulo, hostname])

  function descargar() {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) {
        setError('No se pudo generar el PNG.')
        return
      }
      const url = URL.createObjectURL(blob)
      const enlace = document.createElement('a')
      enlace.href = url
      enlace.download = nombreArchivoImagen(slug, formato.clave)
      document.body.appendChild(enlace)
      enlace.click()
      enlace.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1500)
      setDescargada(true)
      if (temporizador.current) clearTimeout(temporizador.current)
      temporizador.current = setTimeout(() => setDescargada(false), 1800)
    }, 'image/png')
  }

  return (
    <div className="space-y-3">
      <div role="group" aria-label="Fondo de la imagen" className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-medium uppercase tracking-wider text-tenue">Fondo</span>
        {FONDOS_TARJETA.map((opcion) => {
          const activo = opcion.clave === fondo
          return (
            <button
              key={opcion.clave}
              type="button"
              onClick={() => {
                setFondo(opcion.clave)
                setDibujando(true)
              }}
              aria-pressed={activo}
              className={`boton h-8 px-2.5 text-xs ${activo ? 'boton-primario' : 'boton-outline'}`}
            >
              {opcion.nombre}
            </button>
          )
        })}
      </div>

      <div
        role="group"
        aria-label="Formato de la imagen"
        className="flex flex-wrap gap-1.5"
      >
        {FORMATOS_IMAGEN.map((opcion) => {
          const activa = opcion.clave === formato.clave
          return (
            <button
              key={opcion.clave}
              type="button"
              onClick={() => {
                setFormato(opcion)
                setDibujando(true)
              }}
              aria-pressed={activa}
              title={`${opcion.ancho} × ${opcion.alto} px`}
              className={`boton h-8 px-2.5 text-xs ${activa ? 'boton-primario' : 'boton-outline'}`}
            >
              {opcion.nombre}
            </button>
          )
        })}
      </div>

      <div className="flex h-64 items-center justify-center rounded-xl border border-borde bg-realce/50 p-3">
        <canvas
          ref={canvasRef}
          width={formato.ancho}
          height={formato.alto}
          aria-label={`Vista previa de la imagen para ${formato.red} (${formato.ancho} por ${formato.alto} píxeles)`}
          className={`max-h-full max-w-full rounded-md border border-borde transition-opacity ${
            dibujando ? 'opacity-60' : 'opacity-100'
          }`}
        />
      </div>

      <p className="text-[11px] leading-5 text-tenue">
        {formato.nombre} · {formato.ancho} × {formato.alto} px · PNG listo para descargar y subir a
        la red.
      </p>

      <button
        type="button"
        onClick={descargar}
        disabled={dibujando}
        className="boton boton-primario h-10 w-full px-4 text-sm"
      >
        {descargada && <IconoCheck width={16} height={16} />}
        {descargada ? 'Imagen descargada' : 'Descargar PNG'}
      </button>

      {error && (
        <p role="alert" className="text-xs text-red-500">
          {error}
        </p>
      )}
    </div>
  )
}

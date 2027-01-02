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
  // JRL: textos propios de la imagen; null = usar los de la reflexión y el perfil
  const [tituloEditado, setTituloEditado] = useState<string | null>(null)
  const [resumenEditado, setResumenEditado] = useState<string | null>(null)
  const [autorEditado, setAutorEditado] = useState<string | null>(null)
  const tituloFinal = tituloEditado ?? titulo
  const resumenFinal = resumenEditado ?? resumen
  const autorFinal = autorEditado ?? autor
  const hayCambios = tituloEditado !== null || resumenEditado !== null || autorEditado !== null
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
      { formato, fondo, titulo: tituloFinal, resumen: resumenFinal, autor: autorFinal, autorFoto, sitioTitulo, hostname },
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
  }, [formato, fondo, tituloFinal, resumenFinal, autorFinal, autorFoto, sitioTitulo, hostname])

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
      <div className="space-y-2">
        <label className="block">
          <span className="text-[11px] font-medium uppercase tracking-wider text-tenue">
            Título en la imagen
          </span>
          <input
            value={tituloFinal}
            onChange={(e) => setTituloEditado(e.target.value)}
            className="mt-1 w-full rounded-lg border border-borde bg-transparent px-3 py-2 text-sm outline-none placeholder:text-tenue/70 focus-visible:border-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto"
          />
        </label>
        <label className="block">
          <span className="text-[11px] font-medium uppercase tracking-wider text-tenue">
            Resumen en la imagen
          </span>
          <textarea
            value={resumenFinal}
            onChange={(e) => setResumenEditado(e.target.value)}
            rows={2}
            className="mt-1 w-full resize-none rounded-lg border border-borde bg-transparent px-3 py-2 text-[13px] leading-6 outline-none placeholder:text-tenue/70 focus-visible:border-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto"
          />
        </label>
        <div className="flex items-end gap-2">
          <label className="block min-w-0 flex-1">
            <span className="text-[11px] font-medium uppercase tracking-wider text-tenue">
              Autor en la imagen
            </span>
            <input
              value={autorFinal}
              onChange={(e) => setAutorEditado(e.target.value)}
              className="mt-1 w-full rounded-lg border border-borde bg-transparent px-3 py-2 text-sm outline-none placeholder:text-tenue/70 focus-visible:border-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto"
            />
          </label>
          {hayCambios && (
            <button
              type="button"
              onClick={() => {
                setTituloEditado(null)
                setResumenEditado(null)
                setAutorEditado(null)
              }}
              className="boton boton-ghost h-9 shrink-0 px-3 text-xs"
            >
              Restaurar
            </button>
          )}
        </div>
      </div>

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

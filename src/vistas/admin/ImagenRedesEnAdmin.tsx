'use client'

import { useField } from '@payloadcms/ui'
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
import { resumirTexto } from '@/modelos/markdown'

interface PerfilApi {
  nombre?: unknown
  foto?: unknown
}

interface SitioApi {
  titulo?: unknown
}

/**
 * JRL: generador de la imagen para redes integrado en la edición de reflexiones del admin.
 * Toma el título y el resumen del formulario (o un extracto si falta) y el autor/sitio de los globales.
 */
export function ImagenRedesEnAdmin() {
  const tituloCampo = useField<string>({ path: 'title' })
  const resumenCampo = useField<string>({ path: 'resumen' })
  const contenidoCampo = useField<string>({ path: 'content' })
  const slugCampo = useField<string>({ path: 'slug' })

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [formato, setFormato] = useState<FormatoImagen>(FORMATO_POR_DEFECTO)
  const [fondo, setFondo] = useState<FondoTarjeta>('negro')
  // JRL: textos propios de la imagen; null = usar los del formulario y el perfil
  const [tituloEditado, setTituloEditado] = useState<string | null>(null)
  const [resumenEditado, setResumenEditado] = useState<string | null>(null)
  const [autorEditado, setAutorEditado] = useState<string | null>(null)
  const [autor, setAutor] = useState('')
  const [autorFoto, setAutorFoto] = useState('')
  const [sitioTitulo, setSitioTitulo] = useState('Reflexiones')
  const [dibujando, setDibujando] = useState(true)
  const [descargada, setDescargada] = useState(false)
  const [error, setError] = useState('')

  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current)
    },
    [],
  )

  // JRL: autor, foto y nombre del sitio salen de los globales públicos (Perfil y Sitio)
  useEffect(() => {
    let cancelado = false
    Promise.all([
      fetch('/api/globals/perfil?depth=0', { credentials: 'same-origin' })
        .then((r) => (r.ok ? (r.json() as Promise<PerfilApi>) : null))
        .catch(() => null),
      fetch('/api/globals/sitio?depth=0', { credentials: 'same-origin' })
        .then((r) => (r.ok ? (r.json() as Promise<SitioApi>) : null))
        .catch(() => null),
    ]).then(([perfil, sitio]) => {
      if (cancelado) return
      if (perfil && typeof perfil.nombre === 'string' && perfil.nombre.trim()) {
        setAutor(perfil.nombre.trim())
      }
      if (perfil && typeof perfil.foto === 'string') setAutorFoto(perfil.foto)
      if (sitio && typeof sitio.titulo === 'string' && sitio.titulo.trim()) {
        setSitioTitulo(sitio.titulo.trim())
      }
    })
    return () => {
      cancelado = true
    }
  }, [])

  const titulo = typeof tituloCampo.value === 'string' ? tituloCampo.value : ''
  const resumenCampoValor = typeof resumenCampo.value === 'string' ? resumenCampo.value : ''
  const contenido = typeof contenidoCampo.value === 'string' ? contenidoCampo.value : ''
  const slug = typeof slugCampo.value === 'string' ? slugCampo.value : ''
  const resumen = resumenCampoValor.trim() || resumirTexto(contenido, 150)
  const autorBase = autor || sitioTitulo || 'Reflexiones'
  const tituloFinal = tituloEditado ?? titulo
  const resumenFinal = resumenEditado ?? resumen
  const autorFinal = autorEditado ?? autorBase
  const hayCambios = tituloEditado !== null || resumenEditado !== null || autorEditado !== null
  const hayTitulo = Boolean(tituloFinal.trim())

  const hostname = useMemo(() => {
    const base =
      process.env.NEXT_PUBLIC_SITE_URL ??
      (typeof window !== 'undefined' ? window.location.origin : 'https://rodriguezjonathan.com')
    try {
      return new URL(base).hostname
    } catch {
      return base
    }
  }, [])

  useEffect(() => {
    if (!hayTitulo) return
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
  }, [formato, fondo, tituloFinal, resumenFinal, autorFinal, autorFoto, sitioTitulo, hostname, hayTitulo])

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
      enlace.download = nombreArchivoImagen(slug || tituloFinal, formato.clave)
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
    <div className="reflex-imagen-admin">
      <div className="reflex-ia-admin__texto">
        <p className="reflex-ia-admin__titulo">Imagen para redes</p>
        <p className="reflex-ia-admin__ayuda">
          Tarjeta con el título, el resumen, {autorFinal} y {hostname}. Elegí el tamaño de la red y
          descargala en PNG para subirla.
        </p>
      </div>

      {!hayTitulo ? (
        <p className="reflex-compartir-campo__nota">
          Escribí un título y un resumen para generar la imagen.
        </p>
      ) : (
        <>
          <div className="reflex-imagen-admin__campos">
            <label className="reflex-imagen-admin__campo">
              <span>Título en la imagen</span>
              <input
                type="text"
                value={tituloFinal}
                onChange={(e) => setTituloEditado(e.target.value)}
              />
            </label>
            <label className="reflex-imagen-admin__campo">
              <span>Resumen en la imagen</span>
              <textarea
                rows={2}
                value={resumenFinal}
                onChange={(e) => setResumenEditado(e.target.value)}
              />
            </label>
            <div className="reflex-imagen-admin__campo-fila">
              <label className="reflex-imagen-admin__campo">
                <span>Autor en la imagen</span>
                <input
                  type="text"
                  value={autorFinal}
                  onChange={(e) => setAutorEditado(e.target.value)}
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
                  className="reflex-ia-admin__boton"
                >
                  Restaurar
                </button>
              )}
            </div>
          </div>

          <div
            role="group"
            aria-label="Fondo de la imagen"
            className="reflex-imagen-admin__formatos"
          >
            <span className="reflex-imagen-admin__etiqueta">Fondo</span>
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
                  className={`reflex-ia-admin__boton ${
                    activo ? 'reflex-ia-admin__boton--primario' : ''
                  }`}
                >
                  {opcion.nombre}
                </button>
              )
            })}
          </div>

          <div
            role="group"
            aria-label="Formato de la imagen"
            className="reflex-imagen-admin__formatos"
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
                  className={`reflex-ia-admin__boton ${
                    activa ? 'reflex-ia-admin__boton--primario' : ''
                  }`}
                >
                  {opcion.nombre}
                </button>
              )
            })}
          </div>

          <div className="reflex-imagen-admin__vista">
            <canvas
              ref={canvasRef}
              width={formato.ancho}
              height={formato.alto}
              aria-label={`Vista previa de la imagen para ${formato.red} (${formato.ancho} por ${formato.alto} píxeles)`}
              className={`reflex-imagen-admin__canvas ${
                dibujando ? 'reflex-imagen-admin__canvas--dibujando' : ''
              }`}
            />
          </div>

          <div className="reflex-imagen-admin__pie">
            <span className="reflex-imagen-admin__medida">
              {formato.nombre} · {formato.ancho} × {formato.alto} px
            </span>
            <button
              type="button"
              onClick={descargar}
              disabled={dibujando}
              className="reflex-ia-admin__boton reflex-ia-admin__boton--primario"
            >
              {descargada ? 'Imagen descargada ✓' : 'Descargar PNG'}
            </button>
          </div>

          {!resumenCampoValor.trim() && (
            <p className="reflex-imagen-admin__nota">
              Está usando un extracto del contenido. Generá el resumen con «Pulir con IA» para usar
              el resumen de IA.
            </p>
          )}
        </>
      )}

      {error && (
        <p className="reflex-ia-admin__error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

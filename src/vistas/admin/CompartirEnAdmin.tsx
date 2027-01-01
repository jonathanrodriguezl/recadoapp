'use client'

import { useDocumentInfo, useField } from '@payloadcms/ui'
import { useEffect, useMemo, useRef, useState } from 'react'
import { enlaceSeguimiento, textoParaCompartir, type CampoCopy } from '@/modelos/compartir'
import type { Red } from '@/modelos/origen'
import type { CopiasRedes } from '@/modelos/publicacion'

interface FilaRed {
  clave: Red
  nombre: string
  campo: CampoCopy
}

// JRL: Instagram y Facebook comparten el texto de su grupo, pero cada uno tiene su propio enlace medido
const FILAS: FilaRed[] = [
  { clave: 'linkedin', nombre: 'LinkedIn', campo: 'linkedin' },
  { clave: 'x', nombre: 'X / Twitter', campo: 'x_twitter' },
  { clave: 'instagram', nombre: 'Instagram', campo: 'instagram_facebook' },
  { clave: 'facebook', nombre: 'Facebook', campo: 'instagram_facebook' },
  { clave: 'threads', nombre: 'Threads', campo: 'threads' },
]

function copiarAlPortapapeles(texto: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(texto)
      .then(() => true)
      .catch(() => copiarConTextarea(texto))
  }
  return Promise.resolve(copiarConTextarea(texto))
}

function copiarConTextarea(texto: string): boolean {
  try {
    const area = document.createElement('textarea')
    area.value = texto
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(area)
    return ok
  } catch {
    return false
  }
}

/**
 * JRL: bloque «Enlaces para compartir» debajo de Copys para redes en la edición de reflexiones.
 * Muestra el enlace medido por red y copia texto + enlace, aunque la reflexión tenga un borrador
 * más nuevo sin publicar (usa el slug de la versión publicada).
 */
export function CompartirEnAdmin() {
  const { id, hasPublishedDoc } = useDocumentInfo()
  const slugCampo = useField<string>({ path: 'slug' })
  const linkedin = useField<string>({ path: 'socialCopies.linkedin' })
  const xTwitter = useField<string>({ path: 'socialCopies.x_twitter' })
  const instagramFacebook = useField<string>({ path: 'socialCopies.instagram_facebook' })
  const threads = useField<string>({ path: 'socialCopies.threads' })

  const [slugPublicada, setSlugPublicada] = useState('')
  const [estadoPublicada, setEstadoPublicada] = useState<boolean | null>(null)
  const [copiado, setCopiado] = useState<string | null>(null)
  const [aviso, setAviso] = useState('')
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current)
    },
    [],
  )

  // JRL: consultamos la versión publicada real (sin borrador) para usar su slug aunque el formulario tenga cambios sin publicar
  useEffect(() => {
    if (id === undefined || id === null) return
    let cancelado = false
    fetch(`/api/reflections/${id}?draft=false&depth=0`, { credentials: 'same-origin' })
      .then(async (respuesta) => {
        if (!respuesta.ok) return null
        const datos = (await respuesta.json().catch(() => null)) as unknown
        if (!datos || typeof datos !== 'object') return null
        const doc = (datos as { doc?: Record<string, unknown> }).doc ?? (datos as Record<string, unknown>)
        return doc
      })
      .then((doc) => {
        if (cancelado) return
        if (doc && typeof doc.slug === 'string' && doc.slug.trim() && (doc._status === 'published' || doc.status === 'published')) {
          setSlugPublicada(doc.slug)
          setEstadoPublicada(true)
        } else if (doc === null) {
          // JRL: si la consulta falla o no hay doc, no pisamos hasPublishedDoc
          setEstadoPublicada(null)
        } else {
          setEstadoPublicada(false)
        }
      })
      .catch(() => {
        // JRL: sin red dejamos el estado que da el contexto del documento
      })
    return () => {
      cancelado = true
    }
  }, [id])

  const copias: CopiasRedes = useMemo(
    () => ({
      linkedin: typeof linkedin.value === 'string' ? linkedin.value : '',
      x_twitter: typeof xTwitter.value === 'string' ? xTwitter.value : '',
      instagram_facebook:
        typeof instagramFacebook.value === 'string' ? instagramFacebook.value : '',
      threads: typeof threads.value === 'string' ? threads.value : '',
    }),
    [linkedin.value, xTwitter.value, instagramFacebook.value, threads.value],
  )

  const base = (
    process.env.NEXT_PUBLIC_SITE_URL ??
    (typeof window !== 'undefined' ? window.location.origin : '')
  ).replace(/\/+$/, '')

  // JRL: una reflexión nueva (sin id guardado) todavía no puede tener versión publicada
  const publicada = id === undefined || id === null ? false : (estadoPublicada ?? Boolean(hasPublishedDoc))
  const slug = slugPublicada || (typeof slugCampo.value === 'string' ? slugCampo.value : '')

  async function copiar(clave: string, texto: string) {
    setAviso('')
    const ok = await copiarAlPortapapeles(texto)
    if (!ok) {
      setAviso('No se pudo copiar automáticamente. Seleccioná el enlace y copialo a mano.')
      return
    }
    setCopiado(clave)
    if (temporizador.current) clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => setCopiado(null), 1600)
  }

  return (
    <div className="reflex-compartir-copys">
      <p className="reflex-compartir-copys__titulo">Enlaces para compartir</p>
      <p className="reflex-compartir-copys__ayuda">
        Cada red tiene su enlace con seguimiento para saber desde dónde llegan los lectores. Usa
        el texto de «Copys para redes» (lo que ves arriba, aunque todavía no hayas guardado) y
        pégalo con su enlace.
      </p>

      {!publicada || !slug ? (
        <p className="reflex-compartir-copys__nota">
          Esta reflexión todavía no está publicada. Cuando la publiques, acá aparecen los enlaces
          de cada red listos para copiar.
        </p>
      ) : !base ? (
        <p className="reflex-compartir-copys__nota">No se pudo determinar la dirección del sitio.</p>
      ) : (
        <div className="reflex-compartir-copys__lista">
          {FILAS.map(({ clave, nombre, campo }) => {
            const enlace = enlaceSeguimiento(base, slug, clave)
            const texto = textoParaCompartir(copias[campo] ?? '', enlace)
            return (
              <div key={clave} className="reflex-compartir-fila">
                <span className="reflex-compartir-fila__red">{nombre}</span>
                <a
                  href={enlace}
                  target="_blank"
                  rel="noreferrer"
                  className="reflex-compartir-fila__enlace"
                  title="Abrir enlace con seguimiento"
                >
                  {enlace}
                </a>
                <div className="reflex-compartir-fila__acciones">
                  <button
                    type="button"
                    onClick={() => void copiar(`todo-${clave}`, texto)}
                    className="reflex-ia-admin__boton reflex-ia-admin__boton--primario"
                    title={`Copiar el texto de ${nombre} con su enlace`}
                  >
                    {copiado === `todo-${clave}` ? 'Copiado ✓' : 'Copiar texto + enlace'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void copiar(`enlace-${clave}`, enlace)}
                    className="reflex-ia-admin__boton"
                  >
                    {copiado === `enlace-${clave}` ? 'Copiado ✓' : 'Copiar enlace'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {aviso && (
        <p className="reflex-ia-admin__error" role="alert">
          {aviso}
        </p>
      )}
    </div>
  )
}

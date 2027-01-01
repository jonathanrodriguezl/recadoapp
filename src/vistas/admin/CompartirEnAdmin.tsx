'use client'

import { useDocumentInfo, useField } from '@payloadcms/ui'
import { useEffect, useMemo, useRef, useState } from 'react'
import { enlaceSeguimiento, textoParaCompartir, type CampoCopy } from '@/modelos/compartir'
import type { Red } from '@/modelos/origen'

const CAMPO_POR_RED: Record<Red, CampoCopy> = {
  linkedin: 'linkedin',
  x: 'x_twitter',
  instagram: 'instagram_facebook',
  facebook: 'instagram_facebook',
  threads: 'threads',
}

const NOMBRE_RED: Record<Red, string> = {
  linkedin: 'LinkedIn',
  x: 'X / Twitter',
  instagram: 'Instagram',
  facebook: 'Facebook',
  threads: 'Threads',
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

function copiarAlPortapapeles(texto: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(texto)
      .then(() => true)
      .catch(() => copiarConTextarea(texto))
  }
  return Promise.resolve(copiarConTextarea(texto))
}

interface Props {
  /** Redes cuyo enlace y botones de copiar se muestran debajo de este campo de copy. */
  redes?: Red[]
}

/**
 * JRL: debajo de cada campo de «Copys para redes» muestra el enlace medido de su red
 * (Instagram/Facebook comparten texto pero tienen su propio enlace) y los botones para copiar
 * texto + enlace o solo el enlace. Usa la versión publicada aunque haya un borrador pendiente.
 */
export function CompartirCampoEnAdmin({ redes = [] }: Props) {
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

  // JRL: consultamos la versión publicada real para usar su slug aunque el formulario tenga cambios sin publicar
  useEffect(() => {
    if (id === undefined || id === null) return
    let cancelado = false
    fetch(`/api/reflections/${id}?draft=false&depth=0`, { credentials: 'same-origin' })
      .then(async (respuesta) => {
        if (!respuesta.ok) return null
        const datos = (await respuesta.json().catch(() => null)) as unknown
        if (!datos || typeof datos !== 'object') return null
        return (datos as { doc?: Record<string, unknown> }).doc ?? (datos as Record<string, unknown>)
      })
      .then((doc) => {
        if (cancelado) return
        if (
          doc &&
          typeof doc.slug === 'string' &&
          doc.slug.trim() &&
          (doc._status === 'published' || doc.status === 'published')
        ) {
          setSlugPublicada(doc.slug)
          setEstadoPublicada(true)
        } else if (doc !== null) {
          setEstadoPublicada(false)
        }
      })
      .catch(() => {
        // JRL: sin red queda el estado que da el contexto del documento
      })
    return () => {
      cancelado = true
    }
  }, [id])

  const copias = useMemo(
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
  const publicada =
    id === undefined || id === null ? false : (estadoPublicada ?? Boolean(hasPublishedDoc))
  const slug = slugPublicada || (typeof slugCampo.value === 'string' ? slugCampo.value : '')

  async function copiar(clave: string, texto: string) {
    setAviso('')
    const ok = await copiarAlPortapapeles(texto)
    if (!ok) {
      setAviso('No se pudo copiar solo. Seleccioná el enlace y copialo a mano.')
      return
    }
    setCopiado(clave)
    if (temporizador.current) clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => setCopiado(null), 1600)
  }

  if (redes.length === 0) return null

  if (!publicada || !slug || !base) {
    return (
      <div className="reflex-compartir-campo">
        <p className="reflex-compartir-campo__nota">
          El enlace para compartir se activa cuando la reflexión está publicada.
        </p>
      </div>
    )
  }

  return (
    <div className="reflex-compartir-campo">
      {redes.map((red) => {
        const campo = CAMPO_POR_RED[red]
        const enlace = enlaceSeguimiento(base, slug, red)
        const texto = textoParaCompartir(copias[campo] ?? '', enlace)
        return (
          <div key={red} className="reflex-compartir-campo__fila">
            {redes.length > 1 && (
              <span className="reflex-compartir-campo__red">{NOMBRE_RED[red]}</span>
            )}
            <a
              href={enlace}
              target="_blank"
              rel="noreferrer"
              className="reflex-compartir-campo__enlace"
              title="Abrir enlace con seguimiento"
            >
              {enlace}
            </a>
            <div className="reflex-compartir-campo__acciones">
              <button
                type="button"
                onClick={() => void copiar(`todo-${red}`, texto)}
                className="reflex-ia-admin__boton reflex-ia-admin__boton--primario"
                title={`Copiar el texto de ${NOMBRE_RED[red]} con su enlace`}
              >
                {copiado === `todo-${red}` ? 'Copiado ✓' : 'Copiar texto + enlace'}
              </button>
              <button
                type="button"
                onClick={() => void copiar(`enlace-${red}`, enlace)}
                className="reflex-ia-admin__boton"
                title={`Copiar solo el enlace de ${NOMBRE_RED[red]}`}
              >
                {copiado === `enlace-${red}` ? 'Copiado ✓' : 'Copiar enlace'}
              </button>
            </div>
          </div>
        )
      })}

      {aviso && (
        <p className="reflex-ia-admin__error" role="alert">
          {aviso}
        </p>
      )}
    </div>
  )
}

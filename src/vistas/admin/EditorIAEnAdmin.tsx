'use client'

import { useField } from '@payloadcms/ui'
import { useEffect, useRef, useState } from 'react'
import type { PropuestaPulido } from '@/modelos/ia'

type CampoCopy = 'linkedin' | 'x_twitter' | 'instagram_facebook' | 'threads'

const REDES: { clave: CampoCopy; nombre: string }[] = [
  { clave: 'linkedin', nombre: 'LinkedIn' },
  { clave: 'x_twitter', nombre: 'X / Twitter' },
  { clave: 'instagram_facebook', nombre: 'Instagram / Facebook' },
  { clave: 'threads', nombre: 'Threads' },
]

/**
 * JRL: editor con IA integrado en la vista de edición de reflexiones del admin de Payload.
 * Pule el contenido con Gemini y, al aprobar, escribe el texto y los copys en el formulario.
 */
export function EditorIAEnAdmin() {
  const titulo = useField<string>({ path: 'title' })
  const contenido = useField<string>({ path: 'content' })
  const resumen = useField<string>({ path: 'resumen' })
  const linkedin = useField<string>({ path: 'socialCopies.linkedin' })
  const xTwitter = useField<string>({ path: 'socialCopies.x_twitter' })
  const instagramFacebook = useField<string>({ path: 'socialCopies.instagram_facebook' })
  const threads = useField<string>({ path: 'socialCopies.threads' })

  const [cargando, setCargando] = useState(false)
  const [propuesta, setPropuesta] = useState<PropuestaPulido | null>(null)
  const [abierto, setAbierto] = useState(false)
  const [error, setError] = useState('')
  const [aplicado, setAplicado] = useState(false)
  const [copiado, setCopiado] = useState<CampoCopy | null>(null)
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current)
    },
    [],
  )

  const textoActual = typeof contenido.value === 'string' ? contenido.value : ''
  const tituloActual = typeof titulo.value === 'string' ? titulo.value : ''

  async function pulir() {
    if (cargando) return
    if (!textoActual.trim()) {
      setError('Escribí algo en el contenido antes de pulir.')
      return
    }

    if (temporizador.current) clearTimeout(temporizador.current)
    setCargando(true)
    setError('')
    setAplicado(false)

    try {
      const respuesta = await fetch('/api/ai/polish', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: tituloActual, content: textoActual }),
      })
      const datos = (await respuesta.json().catch(() => null)) as
        | (PropuestaPulido & { error?: string })
        | null

      if (!respuesta.ok || !datos?.polished || !datos.socialCopies) {
        throw new Error(datos?.error ?? 'La IA no respondió bien. Intentá de nuevo.')
      }

      if (typeof datos.resumen !== 'string' || !datos.resumen.trim()) {
        throw new Error('La IA no devolvió el resumen. Intentá de nuevo.')
      }
      setPropuesta({
        polished: datos.polished,
        resumen: datos.resumen,
        socialCopies: datos.socialCopies,
      })
      setAbierto(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo pulir el texto.')
    } finally {
      setCargando(false)
    }
  }

  function aprobar() {
    if (!propuesta) return
    // JRL: escribimos directo en el estado del formulario de Payload; se guarda con el botón de siempre
    contenido.setValue(propuesta.polished)
    resumen.setValue(propuesta.resumen)
    linkedin.setValue(propuesta.socialCopies.linkedin)
    xTwitter.setValue(propuesta.socialCopies.x_twitter)
    instagramFacebook.setValue(propuesta.socialCopies.instagram_facebook)
    threads.setValue(propuesta.socialCopies.threads)
    setAplicado(true)
    setAbierto(false)
    setPropuesta(null)
  }

  async function copiar(clave: CampoCopy, texto: string) {
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(clave)
      if (temporizador.current) clearTimeout(temporizador.current)
      temporizador.current = setTimeout(() => setCopiado(null), 1500)
    } catch {
      // JRL: si el portapapeles está bloqueado, el texto queda visible para copiar a mano
    }
  }

  return (
    <div className="reflex-ia-admin">
      <div className="reflex-ia-admin__texto">
        <p className="reflex-ia-admin__titulo">Editor con IA</p>
        <p className="reflex-ia-admin__ayuda">
          Pule el contenido con Gemini respetando tu voz y redacta los copys de LinkedIn, X,
          Instagram/Facebook y Threads. Al aprobar se completan los campos de este formulario.
        </p>
      </div>

      <div className="reflex-ia-admin__acciones">
        <button
          type="button"
          onClick={() => void pulir()}
          disabled={cargando}
          className="reflex-ia-admin__boton reflex-ia-admin__boton--primario"
        >
          {cargando ? 'Puliendo…' : 'Pulir con IA'}
        </button>
        {propuesta && !abierto && (
          <button
            type="button"
            onClick={() => setAbierto(true)}
            className="reflex-ia-admin__boton"
          >
            Ver propuesta
          </button>
        )}
      </div>

      {error && (
        <p className="reflex-ia-admin__error" role="alert">
          {error}
        </p>
      )}
      {aplicado && (
        <p className="reflex-ia-admin__exito" role="status">
          Cambios aplicados al formulario. Guardá o publicá la reflexión para conservarlos.
        </p>
      )}

      {abierto && propuesta && (
        <div
          className="reflex-ia-overlay"
          role="presentation"
          onClick={(evento) => {
            if (evento.target === evento.currentTarget) setAbierto(false)
          }}
        >
          <div
            className="reflex-ia-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Propuesta de la IA"
          >
            <div className="reflex-ia-panel__cabecera">
              <p className="reflex-ia-panel__titulo">Propuesta de la IA</p>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                className="reflex-ia-admin__boton"
                aria-label="Cerrar propuesta"
              >
                Cerrar
              </button>
            </div>

            <div className="reflex-ia-panel__cuerpo">
              <section>
                <p className="reflex-ia-panel__etiqueta">Comparar</p>
                <div className="reflex-ia-panel__comparar">
                  <div className="reflex-ia-panel__caja">
                    <p className="reflex-ia-panel__etiqueta">Antes</p>
                    <p className="reflex-ia-panel__texto">{textoActual}</p>
                  </div>
                  <div className="reflex-ia-panel__caja">
                    <p className="reflex-ia-panel__etiqueta">Después</p>
                    <p className="reflex-ia-panel__texto">{propuesta.polished}</p>
                  </div>
                </div>
              </section>

              <section>
                <p className="reflex-ia-panel__etiqueta">Resumen para la imagen</p>
                <div className="reflex-ia-panel__caja">
                  <p className="reflex-ia-panel__texto" style={{ fontFamily: 'inherit' }}>
                    {propuesta.resumen}
                  </p>
                </div>
              </section>

              <section>
                <p className="reflex-ia-panel__etiqueta">Copys para redes</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {REDES.map(({ clave, nombre }) => (
                    <article key={clave} className="reflex-ia-panel__copy">
                      <div className="reflex-ia-panel__copy-cabecera">
                        <p className="reflex-ia-panel__copy-nombre">{nombre}</p>
                        <button
                          type="button"
                          onClick={() => void copiar(clave, propuesta.socialCopies[clave])}
                          className="reflex-ia-admin__boton"
                        >
                          {copiado === clave ? 'Copiado' : 'Copiar'}
                        </button>
                      </div>
                      <p className="reflex-ia-panel__copy-texto">
                        {propuesta.socialCopies[clave]}
                      </p>
                    </article>
                  ))}
                </div>
              </section>
            </div>

            <div className="reflex-ia-panel__pie">
              <button
                type="button"
                onClick={() => setAbierto(false)}
                className="reflex-ia-admin__boton"
              >
                Descartar
              </button>
              <button
                type="button"
                onClick={aprobar}
                className="reflex-ia-admin__boton reflex-ia-admin__boton--primario"
              >
                Aprobar cambios
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

'use client'

import { useEffect, useRef, useState } from 'react'
import {
  REDES_COMPARTIR_PUBLICO,
  enlaceIntencion,
  enlaceSeguimiento,
} from '@/modelos/compartir'
import { IconoCheck, IconoCopiar } from '@/vistas/escribir/Iconos'

interface Props {
  slug: string
  titulo: string
  urlSitio: string
}

/** Botones para que los lectores compartan el artículo; los enlaces de red pasan por el tracking propio. */
export function CompartirArticulo({ slug, titulo, urlSitio }: Props) {
  const [copiado, setCopiado] = useState<'instagram' | 'enlace' | null>(null)
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current)
    },
    [],
  )

  const base = urlSitio.replace(/\/+$/, '')
  const enlaceArticulo = `${base}/reflexion/${encodeURIComponent(slug)}`

  async function copiar(tipo: 'instagram' | 'enlace', texto: string) {
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(tipo)
      if (temporizador.current) clearTimeout(temporizador.current)
      temporizador.current = setTimeout(() => setCopiado(null), 1800)
    } catch {
      // JRL: si el navegador bloquea el portapapeles, el enlace queda visible en la barra del navegador
    }
  }

  return (
    <section aria-label="Compartir esta reflexión" className="mt-12 border-t border-borde pt-6">
      <p className="text-xs font-medium uppercase tracking-wider text-tenue">
        Compartir esta reflexión
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {REDES_COMPARTIR_PUBLICO.map(({ clave, nombre }) => {
          const enlace = enlaceSeguimiento(urlSitio, slug, clave)
          const href = enlaceIntencion(clave, enlace, titulo)
          if (!href) return null
          return (
            <a
              key={clave}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="boton boton-outline h-9 px-3 text-xs"
            >
              {nombre}
            </a>
          )
        })}

        <button
          type="button"
          onClick={() => void copiar('instagram', enlaceSeguimiento(urlSitio, slug, 'instagram'))}
          title="Copiar el enlace con seguimiento para pegarlo en Instagram"
          className="boton boton-outline h-9 px-3 text-xs"
        >
          {copiado === 'instagram' ? (
            <>
              <IconoCheck width={14} height={14} /> Enlace para Instagram copiado
            </>
          ) : (
            'Copiar para Instagram'
          )}
        </button>

        <button
          type="button"
          onClick={() => void copiar('enlace', enlaceArticulo)}
          className="boton boton-ghost h-9 px-3 text-xs"
        >
          {copiado === 'enlace' ? (
            <>
              <IconoCheck width={14} height={14} /> Enlace copiado
            </>
          ) : (
            <>
              <IconoCopiar width={14} height={14} /> Copiar enlace
            </>
          )}
        </button>
      </div>
      <p className="mt-2 text-[11px] leading-5 text-tenue">
        LinkedIn, X, Facebook y Threads usan enlaces con seguimiento para saber desde qué red
        llegan los lectores.
      </p>
    </section>
  )
}

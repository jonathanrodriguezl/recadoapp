'use client'

import { useFormFields } from '@payloadcms/ui'
import { useEffect, useRef, useState } from 'react'
import {
  REDES_COMPARTIR,
  enlaceSeguimiento,
  textoParaCompartir,
  type CampoCopy,
} from '@/modelos/compartir'
import type { Red } from '@/modelos/origen'
import type { CopiasRedes } from '@/modelos/publicacion'

/**
 * JRL: bloque de compartir en la vista de edición del admin de Payload.
 * Solo aparece cuando la reflexión está publicada y copia el texto de cada red con su enlace medido.
 */
export function CompartirEnAdmin() {
  const datos = useFormFields(([fields]) => {
    const copiasRaw = fields.socialCopies?.value as Partial<CopiasRedes> | undefined
    return {
      slug: typeof fields.slug?.value === 'string' ? fields.slug.value : '',
      status: fields.status?.value,
      estadoInterno: fields._status?.value,
      copias: {
        linkedin: copiasRaw?.linkedin ?? '',
        x_twitter: copiasRaw?.x_twitter ?? '',
        instagram_facebook: copiasRaw?.instagram_facebook ?? '',
        threads: copiasRaw?.threads ?? '',
      } as CopiasRedes,
    }
  })

  const [copiado, setCopiado] = useState<string | null>(null)
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current)
    },
    [],
  )

  const publicada = datos.status === 'published' && datos.estadoInterno === 'published'
  if (!publicada || !datos.slug) return null

  const base =
    (process.env.NEXT_PUBLIC_SITE_URL ?? '').replace(/\/+$/, '') ||
    (typeof window !== 'undefined' ? window.location.origin : '')

  async function copiar(clave: Red, campo: CampoCopy) {
    if (!datos.slug) return
    const enlace = enlaceSeguimiento(base, datos.slug, clave)
    const texto = textoParaCompartir(datos.copias[campo] ?? '', enlace)
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(clave)
      if (temporizador.current) clearTimeout(temporizador.current)
      temporizador.current = setTimeout(() => setCopiado(null), 1600)
    } catch {
      // JRL: si el navegador bloquea el portapapeles, se puede copiar desde «Compartir» en /escribir
    }
  }

  return (
    <div className="reflex-compartir-admin">
      <p className="reflex-compartir-admin__titulo">Compartir en redes</p>
      <p className="reflex-compartir-admin__ayuda">
        Copia el texto de cada red con su enlace medido. Para ver el panel completo, abrí el
        editor con IA.
      </p>
      <div className="reflex-compartir-admin__lista">
        {REDES_COMPARTIR.map(({ clave, nombre, campo }) => (
          <button
            key={clave}
            type="button"
            onClick={() => void copiar(clave, campo)}
            className="reflex-compartir-admin__boton"
          >
            <span>{nombre}</span>
            <span className="reflex-compartir-admin__estado">
              {copiado === clave ? 'Copiado ✓' : 'Copiar texto + enlace'}
            </span>
          </button>
        ))}
        <a
          href={`${base}/reflexion/${datos.slug}`}
          target="_blank"
          rel="noreferrer"
          className="reflex-compartir-admin__boton"
          style={{ textDecoration: 'none' }}
        >
          <span>Ver artículo</span>
          <span className="reflex-compartir-admin__estado">↗</span>
        </a>
        <a href="/escribir" className="reflex-compartir-admin__boton" style={{ textDecoration: 'none' }}>
          <span>Abrir editor con IA</span>
          <span className="reflex-compartir-admin__estado">→</span>
        </a>
      </div>
    </div>
  )
}

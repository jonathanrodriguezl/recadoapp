'use client'

import { useEffect, useRef, useState } from 'react'
import {
  REDES_COMPARTIR,
  enlaceArticuloConUtm,
  enlaceSeguimiento,
  textoParaCompartir,
} from '@/modelos/compartir'
import type { CopiasRedes } from './tipos'
import { IconoCheck, IconoCerrar, IconoCopiar } from './Iconos'

interface Props {
  slug: string
  publicada: boolean
  copias: CopiasRedes
  urlSitio: string
  onCerrar: () => void
  /** Genera los copys con IA cuando la reflexión publicada todavía no tiene texto para esta red. */
  onGenerarCopys?: () => void
}

/** Panel para elegir red, copiar el texto con el enlace medido y ver a dónde redirige. */
export function PanelCompartir({ slug, publicada, copias, urlSitio, onCerrar, onGenerarCopys }: Props) {
  const [redActiva, setRedActiva] = useState(REDES_COMPARTIR[0].clave)
  const [copiado, setCopiado] = useState<'todo' | 'enlace' | null>(null)
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current)
    },
    [],
  )

  const red = REDES_COMPARTIR.find((r) => r.clave === redActiva) ?? REDES_COMPARTIR[0]
  const copy = copias[red.campo] ?? ''
  const enlace = slug ? enlaceSeguimiento(urlSitio, slug, red.clave) : ''
  const listo = publicada && Boolean(slug)
  const textoCompleto = listo ? textoParaCompartir(copy, enlace) : copy.trim()
  const destino = slug ? enlaceArticuloConUtm(urlSitio, slug, red.clave) : ''

  async function copiar(tipo: 'todo' | 'enlace', texto: string) {
    if (!texto) return
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(tipo)
      if (temporizador.current) clearTimeout(temporizador.current)
      temporizador.current = setTimeout(() => setCopiado(null), 1600)
    } catch {
      // JRL: si el navegador bloquea el portapapeles, el texto queda visible para copiarlo a mano
    }
  }

  return (
    <aside
      aria-label="Compartir con seguimiento"
      className="absolute inset-0 z-30 flex w-full flex-col border-l border-borde bg-superficie lg:static lg:z-auto lg:w-[440px] lg:shrink-0"
    >
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-borde px-4">
        <div className="flex min-w-0 items-center gap-2">
          <p className="text-sm font-medium">Compartir</p>
          <span
            className={`inline-flex items-center gap-1 text-[11px] ${
              publicada ? 'text-emerald-600 dark:text-emerald-400' : 'text-tenue'
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${
                publicada ? 'bg-emerald-500' : 'bg-tenue/40'
              }`}
            />
            {publicada ? 'Publicada' : 'Borrador'}
          </span>
        </div>
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar compartir"
          className="boton boton-ghost boton-tenue h-8 w-8 shrink-0 p-0"
        >
          <IconoCerrar />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
        <section>
          <h2 className="mb-2 text-xs font-medium uppercase tracking-wider text-tenue">
            ¿Dónde lo vas a pegar?
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {REDES_COMPARTIR.map((opcion) => {
              const activa = opcion.clave === redActiva
              return (
                <button
                  key={opcion.clave}
                  type="button"
                  onClick={() => setRedActiva(opcion.clave)}
                  aria-pressed={activa}
                  className={`boton min-h-8 px-3 py-1.5 text-xs ${activa ? 'boton-primario' : 'boton-outline'}`}
                >
                  {opcion.nombre}
                </button>
              )
            })}
          </div>
        </section>

        {!listo && (
          <p className="rounded-xl border border-borde bg-realce px-3 py-2.5 text-xs text-tenue">
            Publica la reflexión para activar el enlace con seguimiento. Mientras sea borrador
            solo puedes copiar el texto.
          </p>
        )}

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-medium uppercase tracking-wider text-tenue">
              Copy para {red.nombre}
            </h2>
          </div>
          {copy.trim() ? (
            <p className="whitespace-pre-wrap break-words rounded-xl border border-borde bg-fondo p-3 text-[13px] leading-6">
              {copy}
            </p>
          ) : (
            <div className="rounded-xl border border-dashed border-borde p-3">
              <p className="text-xs leading-5 text-tenue">
                Esta reflexión todavía no tiene texto para {red.nombre}.
                {listo
                  ? ' Generá los copys con IA y aprobalos para tenerlos listos.'
                  : ' Usa «Pulir con IA», aproba los cambios y publica.'}
              </p>
              {listo && onGenerarCopys && (
                <button
                  type="button"
                  onClick={onGenerarCopys}
                  className="boton boton-outline mt-3 h-9 px-3 text-xs"
                >
                  Generar copys con IA
                </button>
              )}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-2 text-xs font-medium uppercase tracking-wider text-tenue">
            Enlace con seguimiento
          </h2>
          <div className="rounded-xl border border-borde bg-fondo p-3">
            <p className="break-all font-mono text-[13px] leading-6">
              {enlace || 'Ponle un título a la reflexión para generar el enlace.'}
            </p>
            {destino && (
              <p className="mt-2 break-all text-[11px] leading-5 text-tenue">
                Redirige a <span className="font-mono">{destino}</span>
              </p>
            )}
            <p className="mt-2 text-[11px] leading-5 text-tenue">
              Cada clic queda registrado con la red de origen y se ve en Estadísticas.
            </p>
          </div>
        </section>
      </div>

      <div className="shrink-0 space-y-2 border-t border-borde p-3">
        <button
          type="button"
          onClick={() => void copiar('todo', textoCompleto)}
          disabled={!textoCompleto}
          className="boton boton-primario h-10 w-full px-4 text-sm"
        >
          {copiado === 'todo' ? <IconoCheck width={16} height={16} /> : <IconoCopiar width={16} height={16} />}
          {copiado === 'todo'
            ? 'Copiado'
            : listo
              ? 'Copiar texto + enlace'
              : 'Copiar solo texto'}
        </button>

        <button
          type="button"
          onClick={() => void copiar('enlace', enlace)}
          disabled={!listo}
          className="boton boton-outline h-10 w-full px-4 text-sm"
        >
          {copiado === 'enlace' ? <IconoCheck width={16} height={16} /> : <IconoCopiar width={16} height={16} />}
          {copiado === 'enlace' ? 'Enlace copiado' : 'Copiar solo enlace'}
        </button>
      </div>
    </aside>
  )
}

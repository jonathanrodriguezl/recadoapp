'use client'

import { useEffect, useRef, useState } from 'react'
import type { PropuestaPulido } from '@/modelos/ia'
import type { CopiasRedes } from './tipos'
import { IconoCheck, IconoCerrar, IconoCopiar } from './Iconos'

interface Props {
  antes: { titulo: string; contenido: string }
  propuesta: PropuestaPulido
  aprobando: boolean
  onCerrar: () => void
  onAprobar: () => void
}

const REDES: { clave: keyof CopiasRedes; nombre: string }[] = [
  { clave: 'linkedin', nombre: 'LinkedIn' },
  { clave: 'x_twitter', nombre: 'X / Twitter' },
  { clave: 'instagram_facebook', nombre: 'Instagram / Facebook' },
  { clave: 'threads', nombre: 'Threads' },
]

export function PanelIA({ antes, propuesta, aprobando, onCerrar, onAprobar }: Props) {
  const [copiado, setCopiado] = useState<keyof CopiasRedes | 'texto' | null>(null)
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current)
    },
    [],
  )

  async function copiar(clave: keyof CopiasRedes | 'texto', texto: string) {
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(clave)
      if (temporizador.current) clearTimeout(temporizador.current)
      temporizador.current = setTimeout(() => setCopiado(null), 1500)
    } catch {
      // JRL: si el navegador bloquea el portapapeles, el texto queda visible para copiarlo a mano
    }
  }

  return (
    <aside
      aria-label="Propuesta de la IA"
      className="absolute inset-0 z-30 flex w-full flex-col border-l border-borde bg-superficie lg:static lg:z-auto lg:w-[560px] lg:shrink-0"
    >
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-borde px-4">
        <p className="text-sm font-medium">Propuesta de la IA</p>
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar propuesta"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-tenue transition-colors outline-none hover:bg-realce hover:text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto"
        >
          <IconoCerrar />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4">
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-medium uppercase tracking-wider text-tenue">Comparar</h2>
            <button
              type="button"
              onClick={() => void copiar('texto', propuesta.polished)}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 py-1 text-xs text-tenue transition-colors outline-none hover:bg-realce hover:text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto"
            >
              {copiado === 'texto' ? <IconoCheck width={14} height={14} /> : <IconoCopiar width={14} height={14} />}
              {copiado === 'texto' ? 'Copiado' : 'Copiar texto pulido'}
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <article className="rounded-xl border border-borde bg-fondo p-3">
              <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-tenue">Antes</p>
              <pre className="whitespace-pre-wrap break-words font-mono text-[13px] leading-6 text-tenue">
                {antes.contenido}
              </pre>
            </article>
            <article className="rounded-xl border border-borde bg-fondo p-3">
              <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-tenue">Después</p>
              <pre className="whitespace-pre-wrap break-words font-mono text-[13px] leading-6 text-texto">
                {propuesta.polished}
              </pre>
            </article>
          </div>
        </section>

        <section>
          <h2 className="mb-2 text-xs font-medium uppercase tracking-wider text-tenue">
            Copys para redes
          </h2>
          <div className="space-y-3">
            {REDES.map(({ clave, nombre }) => (
              <article key={clave} className="rounded-xl border border-borde bg-fondo p-3">
                <div className="mb-1.5 flex items-center justify-between">
                  <p className="text-xs font-medium">{nombre}</p>
                  <button
                    type="button"
                    onClick={() => void copiar(clave, propuesta.socialCopies[clave])}
                    aria-label={`Copiar copy de ${nombre}`}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 py-1 text-xs text-tenue transition-colors outline-none hover:bg-realce hover:text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto"
                  >
                    {copiado === clave ? (
                      <IconoCheck width={14} height={14} />
                    ) : (
                      <IconoCopiar width={14} height={14} />
                    )}
                    {copiado === clave ? 'Copiado' : 'Copiar'}
                  </button>
                </div>
                <p className="whitespace-pre-wrap break-words text-[13px] leading-6 text-texto">
                  {propuesta.socialCopies[clave]}
                </p>
              </article>
            ))}
          </div>
        </section>
      </div>

      <div className="shrink-0 border-t border-borde p-3">
        <button
          type="button"
          onClick={onAprobar}
          disabled={aprobando}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-texto px-4 text-sm font-medium text-fondo transition-opacity outline-none hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto disabled:opacity-50"
        >
          <IconoCheck width={16} height={16} />
          {aprobando ? 'Guardando…' : 'Aprobar cambios'}
        </button>
      </div>
    </aside>
  )
}

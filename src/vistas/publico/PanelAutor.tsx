import type { EventoProximo, PerfilPublico } from '@/modelos/consulta'
import { formatearFechaEvento } from '@/modelos/fecha'
import { TextoConEnlaces } from './TextoConEnlaces'

function urlExterna(valor: string): string {
  return /^https?:\/\//i.test(valor) ? valor : ''
}

function urlFoto(valor: string): string {
  return /^(https?:\/\/|data:image\/)/i.test(valor) ? valor : ''
}

interface Props {
  perfil: PerfilPublico
  eventos: EventoProximo[]
}

/** Panel izquierdo del sitio público: tarjeta del autor y próximos eventos con estilo editorial moderno. */
export function PanelAutor({ perfil, eventos }: Props) {
  const foto = urlFoto(perfil.foto)
  const enlacePerfil = urlExterna(perfil.enlace)
  const inicial = perfil.nombre.trim().charAt(0).toUpperCase() || 'R'

  return (
    <div className="space-y-7">
      <section
        aria-label="Sobre el autor"
        className="relative overflow-hidden rounded-2xl border border-borde bg-superficie p-5"
      >
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-acento" />

        <div className="flex items-center gap-4">
          {foto ? (
            // eslint-disable-next-line @next/next/no-img-element -- JRL: la foto puede ser una data URL guardada en la base
            <img
              src={foto}
              alt={`Foto de ${perfil.nombre}`}
              className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-acento ring-offset-2 ring-offset-superficie"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-acento text-2xl font-bold text-sobre-acento"
            >
              {inicial}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-base font-semibold tracking-tight">{perfil.nombre}</p>
            {perfil.frase && (
              <p className="mt-1 whitespace-pre-line text-xs leading-5 text-tenue">
                <TextoConEnlaces texto={perfil.frase} />
              </p>
            )}
          </div>
        </div>

        {perfil.bio && (
          <p className="mt-4 whitespace-pre-line text-sm leading-6 text-tenue">
            <TextoConEnlaces texto={perfil.bio} />
          </p>
        )}

        {enlacePerfil && (
          <a
            href={enlacePerfil}
            target="_blank"
            rel="noopener noreferrer"
            className="boton boton-outline mt-4 h-9 px-3.5 text-xs"
          >
            {perfil.textoEnlace || 'Conocer más'} <span aria-hidden="true">→</span>
          </a>
        )}
      </section>

      <section aria-label="Próximos eventos">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-tenue">
            Próximos eventos
          </h2>
          {eventos.length > 0 && (
            <span className="inline-flex min-w-6 items-center justify-center rounded-md bg-acento px-1.5 py-0.5 text-[11px] font-semibold text-sobre-acento">
              {eventos.length}
            </span>
          )}
        </div>

        {eventos.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-dashed border-borde px-4 py-5">
            <p className="text-sm leading-6 text-tenue">Por ahora no hay fechas anunciadas.</p>
          </div>
        ) : (
          <ul className="mt-3 space-y-3">
            {eventos.map((evento) => {
              const enlace = urlExterna(evento.enlace)
              return (
                <li
                  key={String(evento.id)}
                  className="rounded-2xl border border-borde bg-fondo p-4 transition-colors hover:border-acento"
                >
                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-tenue">
                    <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-acento" />
                    <time dateTime={evento.fecha}>{formatearFechaEvento(evento.fecha)}</time>
                  </div>

                  <p className="mt-2 text-[15px] font-semibold leading-snug">{evento.titulo}</p>
                  {evento.lugar && <p className="mt-1 text-xs text-tenue">{evento.lugar}</p>}
                  {evento.descripcion && (
                    <p className="mt-2.5 line-clamp-3 text-xs leading-5 text-tenue">
                      {evento.descripcion}
                    </p>
                  )}
                  {enlace && (
                    <a
                      href={enlace}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="boton boton-ghost -ml-2 mt-2 h-8 px-2.5 text-xs"
                    >
                      Inscribirme <span aria-hidden="true">→</span>
                    </a>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}

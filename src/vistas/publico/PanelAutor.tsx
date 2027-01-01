import type { EventoProximo, PerfilPublico } from '@/modelos/consulta'
import { formatearFechaEvento } from '@/modelos/fecha'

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

/** Panel izquierdo del sitio público: foto y perfil del autor + próximos eventos. */
export function PanelAutor({ perfil, eventos }: Props) {
  const foto = urlFoto(perfil.foto)
  const enlacePerfil = urlExterna(perfil.enlace)
  const inicial = perfil.nombre.trim().charAt(0).toUpperCase() || 'R'

  return (
    <div className="space-y-8">
      <section aria-label="Sobre el autor" className="rounded-2xl border border-borde p-5">
        <div className="flex items-start gap-4">
          {foto ? (
            // eslint-disable-next-line @next/next/no-img-element -- JRL: la foto puede ser una data URL guardada en la base
            <img
              src={foto}
              alt={`Foto de ${perfil.nombre}`}
              className="h-16 w-16 shrink-0 rounded-full object-cover ring-1 ring-borde"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-acento text-xl font-semibold text-sobre-acento"
            >
              {inicial}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-base font-semibold tracking-tight">{perfil.nombre}</p>
            {perfil.frase && (
              <p className="mt-0.5 text-xs leading-5 text-tenue">{perfil.frase}</p>
            )}
          </div>
        </div>

        {perfil.bio && (
          <p className="mt-4 whitespace-pre-line text-sm leading-6 text-tenue">{perfil.bio}</p>
        )}

        {enlacePerfil && (
          <a
            href={enlacePerfil}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block text-sm font-medium underline underline-offset-4"
          >
            Conocer más →
          </a>
        )}
      </section>

      <section aria-label="Próximos eventos">
        <h2 className="text-xs font-medium uppercase tracking-wider text-tenue">
          Próximos eventos
        </h2>
        {eventos.length === 0 ? (
          <p className="mt-3 text-sm text-tenue">Por ahora no hay fechas anunciadas.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {eventos.map((evento) => {
              const enlace = urlExterna(evento.enlace)
              return (
                <li key={String(evento.id)} className="rounded-xl border border-borde p-4">
                  <time
                    dateTime={evento.fecha}
                    className="text-[11px] font-medium uppercase tracking-wider text-tenue"
                  >
                    {formatearFechaEvento(evento.fecha)}
                  </time>
                  <p className="mt-1 text-sm font-semibold leading-5">{evento.titulo}</p>
                  {evento.lugar && <p className="mt-1 text-xs text-tenue">{evento.lugar}</p>}
                  {evento.descripcion && (
                    <p className="mt-2 line-clamp-3 text-xs leading-5 text-tenue">
                      {evento.descripcion}
                    </p>
                  )}
                  {enlace && (
                    <a
                      href={enlace}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-block text-xs font-medium underline underline-offset-4"
                    >
                      Inscribirme →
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

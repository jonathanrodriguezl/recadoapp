import config from '@payload-config'
import Link from 'next/link'
import { getPayload } from 'payload'
import { listarPublicadas } from '@/modelos/consulta'
import { formatearFecha } from '@/modelos/fecha'
import { textoPlano } from '@/modelos/markdown'
import { FormularioSuscripcion } from '@/vistas/publico/FormularioSuscripcion'

export const dynamic = 'force-dynamic'

export default async function InicioPage() {
  const payload = await getPayload({ config })
  const reflexiones = await listarPublicadas(payload)

  return (
    <div>
      <section className="border-b border-borde pb-10">
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
          Reflexiones diarias
        </h1>
        <p className="mt-3 max-w-lg text-tenue">
          Una idea al día, escrita sin prisa. Déjame tu correo y te llega directo.
        </p>
        <FormularioSuscripcion className="mt-6" />
      </section>

      <section aria-label="Reflexiones publicadas" className="pt-4">
        {reflexiones.length === 0 ? (
          <p className="py-12 text-center text-sm text-tenue">
            Pronto habrá la primera reflexión.
          </p>
        ) : (
          <ul className="divide-y divide-borde">
            {reflexiones.map((r) => (
              <li key={String(r.id)} className="py-7 first:pt-4">
                <article>
                  <time
                    dateTime={r.publishedAt ?? undefined}
                    className="text-xs uppercase tracking-wider text-tenue"
                  >
                    {formatearFecha(r.publishedAt)}
                  </time>
                  <h2 className="mt-2 text-xl font-semibold tracking-tight md:text-2xl">
                    <Link href={`/reflexion/${r.slug}`} className="hover:underline hover:underline-offset-4">
                      {r.title}
                    </Link>
                  </h2>
                  <p className="mt-2 line-clamp-3 text-[15px] leading-7 text-tenue">
                    {textoPlano(r.content).slice(0, 220)}
                  </p>
                  <Link
                    href={`/reflexion/${r.slug}`}
                    className="mt-3 inline-block text-sm font-medium underline underline-offset-4"
                  >
                    Seguir leyendo
                  </Link>
                </article>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

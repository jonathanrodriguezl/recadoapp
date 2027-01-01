import config from '@payload-config'
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { agregarEstadisticas } from '@/modelos/estadisticas'
import { ETIQUETAS_ORIGEN } from '@/modelos/origen'
import { IconoVolver } from '@/vistas/escribir/Iconos'
import { AlternarTema } from '@/vistas/navegacion/AlternarTema'
import { NavegacionPrincipal } from '@/vistas/navegacion/NavegacionPrincipal'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Estadísticas',
  robots: { index: false, follow: false },
}

export default async function EstadisticasPage() {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })

  if (!user) redirect('/admin/login')

  const [visitas, suscriptores, reflexiones] = await Promise.all([
    payload.find({
      collection: 'visits',
      pagination: false,
      depth: 0,
      overrideAccess: false,
      user,
    }),
    payload.find({
      collection: 'subscribers',
      pagination: false,
      depth: 0,
      overrideAccess: false,
      user,
    }),
    payload.find({
      collection: 'reflections',
      draft: true,
      pagination: false,
      depth: 0,
      overrideAccess: false,
      user,
    }),
  ])

  const resumen = agregarEstadisticas(visitas.docs, suscriptores.docs)

  const titulos = new Map<string, string>()
  const publicadas = new Set<string>()
  for (const doc of reflexiones.docs) {
    const d = doc as { slug?: unknown; title?: unknown; status?: unknown; _status?: unknown }
    if (typeof d.slug === 'string' && typeof d.title === 'string') {
      titulos.set(d.slug, d.title)
      if (d.status === 'published' && d._status === 'published') publicadas.add(d.slug)
    }
  }

  const redesConDatos = resumen.porRed.filter(
    (fila) => fila.paginas + fila.clics + fila.suscriptores > 0,
  )

  return (
    <div className="min-h-dvh bg-fondo text-texto">
      {/* JRL: misma navegación que el editor, fija arriba, para volver al editor o al panel desde cualquier punto */}
      <header className="sticky top-0 z-10 border-b border-borde bg-fondo">
        <div className="flex min-h-12 items-center gap-1 px-2 py-1.5 sm:px-3">
          <NavegacionPrincipal activa="estadisticas" className="min-w-0 flex-1" />
          <AlternarTema />
        </div>
      </header>

      <div className="mx-auto w-full max-w-3xl px-5 py-10 md:py-14">
        <Link
          href="/escribir"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-md text-sm font-medium text-tenue transition-colors outline-none hover:text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto"
        >
          <IconoVolver width={16} height={16} />
          Volver al editor
        </Link>

        <header className="mt-6 border-b border-borde pb-8">
          <h1 className="text-3xl font-semibold tracking-tight">Estadísticas</h1>
          <p className="mt-2 text-sm text-tenue">
            Datos propios de recadoapp: visitas a cada reflexión, clics en los enlaces compartidos
            y suscriptores atribuidos por red de origen.
          </p>
        </header>

        <section className="mt-8 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-borde border-t-2 border-t-acento p-5">
            <p className="text-xs uppercase tracking-wider text-tenue">Visitas</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight">
              {resumen.totales.paginas}
            </p>
          </div>
          <div className="rounded-2xl border border-borde border-t-2 border-t-acento p-5">
            <p className="text-xs uppercase tracking-wider text-tenue">Clics de enlaces</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight">
              {resumen.totales.clics}
            </p>
          </div>
          <div className="rounded-2xl border border-borde border-t-2 border-t-acento p-5">
            <p className="text-xs uppercase tracking-wider text-tenue">Suscriptores activos</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight">
              {resumen.totales.suscriptores}
            </p>
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-lg font-semibold tracking-tight">Por red</h2>
          {redesConDatos.length === 0 ? (
            <p className="mt-2 text-sm text-tenue">
              Todavía no hay tráfico registrado. Comparte una reflexión desde «Compartir» en el
              editor para empezar a medir.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-2xl border border-borde">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-borde text-xs uppercase tracking-wider text-tenue">
                  <tr>
                    <th className="px-4 py-3 font-medium">Red</th>
                    <th className="px-4 py-3 text-right font-medium">Visitas</th>
                    <th className="px-4 py-3 text-right font-medium">Clics</th>
                    <th className="px-4 py-3 text-right font-medium">Suscriptores</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borde">
                  {redesConDatos.map((fila) => (
                    <tr key={fila.origen}>
                      <td className="px-4 py-3 font-medium">
                        {ETIQUETAS_ORIGEN[fila.origen]}
                      </td>
                      <td className="px-4 py-3 text-right">{fila.paginas}</td>
                      <td className="px-4 py-3 text-right">{fila.clics}</td>
                      <td className="px-4 py-3 text-right">{fila.suscriptores}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="mt-10">
          <h2 className="text-lg font-semibold tracking-tight">Por reflexión</h2>
          {resumen.porReflexion.length === 0 ? (
            <p className="mt-2 text-sm text-tenue">Todavía no hay datos por reflexión.</p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-2xl border border-borde">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-borde text-xs uppercase tracking-wider text-tenue">
                  <tr>
                    <th className="px-4 py-3 font-medium">Reflexión</th>
                    <th className="px-4 py-3 text-right font-medium">Visitas</th>
                    <th className="px-4 py-3 text-right font-medium">Clics</th>
                    <th className="px-4 py-3 text-right font-medium">Suscriptores</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borde">
                  {resumen.porReflexion.map((fila) => (
                    <tr key={fila.slug}>
                      <td className="px-4 py-3">
                        {publicadas.has(fila.slug) ? (
                          <a
                            href={`/reflexion/${fila.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="font-medium underline underline-offset-4"
                          >
                            {titulos.get(fila.slug) || fila.slug}
                          </a>
                        ) : (
                          <span className="font-medium">{titulos.get(fila.slug) || fila.slug}</span>
                        )}
                        <span className="block font-mono text-[11px] text-tenue">{fila.slug}</span>
                      </td>
                      <td className="px-4 py-3 text-right">{fila.paginas}</td>
                      <td className="px-4 py-3 text-right">{fila.clics}</td>
                      <td className="px-4 py-3 text-right">{fila.suscriptores}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

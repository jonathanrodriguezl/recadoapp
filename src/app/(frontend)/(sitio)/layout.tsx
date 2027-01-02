import config from '@payload-config'
import Link from 'next/link'
import { getPayload } from 'payload'
import type { ReactNode } from 'react'
import { listarProximosEventos, obtenerPerfil, obtenerSitio } from '@/modelos/consulta'
import { urlSitioPublica } from '@/modelos/sitioUrl'
import { FormularioSuscripcion } from '@/vistas/publico/FormularioSuscripcion'
import { PanelAutor } from '@/vistas/publico/PanelAutor'

export const dynamic = 'force-dynamic'

export default async function LayoutSitio({ children }: { children: ReactNode }) {
  const payload = await getPayload({ config })
  const [sitio, perfil, eventos] = await Promise.all([
    obtenerSitio(payload),
    obtenerPerfil(payload),
    listarProximosEventos(payload),
  ])

  const enlacePerfil = /^https?:\/\//i.test(perfil.enlace) ? perfil.enlace : undefined
  const imagenPerfil = /^https?:\/\//i.test(perfil.foto) ? perfil.foto : undefined
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: sitio.titulo,
        description: sitio.bajada,
        url: urlSitioPublica(),
        inLanguage: 'es',
      },
      {
        '@type': 'Person',
        name: perfil.nombre,
        ...(perfil.frase ? { description: perfil.frase } : {}),
        ...(imagenPerfil ? { image: imagenPerfil } : {}),
        ...(enlacePerfil ? { url: enlacePerfil } : {}),
      },
    ],
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <header className="border-b border-borde">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4">
          <Link href="/" className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-tight">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-acento" />
            {sitio.titulo}
          </Link>
          <FormularioSuscripcion compacto />
        </div>
      </header>

      {/* JRL: en escritorio el panel del autor va a la izquierda, fijo al hacer scroll; en móvil baja después del contenido */}
      <div className="mx-auto flex w-full max-w-6xl flex-1 items-start gap-10 px-5 py-10 md:py-14">
        <aside className="hidden w-72 shrink-0 lg:block xl:w-80">
          <div className="sticky top-8">
            <PanelAutor perfil={perfil} eventos={eventos} />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <main className="mx-auto w-full max-w-3xl">{children}</main>

          <div className="mx-auto mt-12 w-full max-w-3xl border-t border-borde pt-8 lg:hidden">
            <PanelAutor perfil={perfil} eventos={eventos} />
          </div>
        </div>
      </div>

      <footer className="border-t border-borde">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 sm:flex-row sm:items-start sm:justify-between">
          <p className="max-w-sm text-sm leading-6 text-tenue">{sitio.bajada}</p>
          <FormularioSuscripcion compacto />
        </div>
      </footer>
    </div>
  )
}

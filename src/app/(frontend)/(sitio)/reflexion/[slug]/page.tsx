import config from '@payload-config'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import {
  buscarPublicadaPorSlug,
  obtenerPerfil,
  obtenerSitio,
  obtenerVecinas,
} from '@/modelos/consulta'
import { formatearFecha } from '@/modelos/fecha'
import { renderizarMarkdown, resumirTexto } from '@/modelos/markdown'
import { urlAbsoluta, urlSitioPublica } from '@/modelos/sitioUrl'
import { CompartirArticulo } from '@/vistas/publico/CompartirArticulo'
import { FormularioSuscripcion } from '@/vistas/publico/FormularioSuscripcion'
import { RegistrarVisita } from '@/vistas/publico/RegistrarVisita'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const payload = await getPayload({ config })
  const reflexion = await buscarPublicadaPorSlug(payload, slug)

  if (!reflexion) {
    return { title: 'Reflexión no encontrada', robots: { index: false, follow: false } }
  }

  const [sitio, perfil] = await Promise.all([obtenerSitio(payload), obtenerPerfil(payload)])
  const descripcion = resumirTexto(reflexion.content, 160)
  const ruta = `/reflexion/${reflexion.slug}`

  return {
    title: reflexion.title,
    description: descripcion,
    alternates: { canonical: ruta },
    openGraph: {
      type: 'article',
      title: reflexion.title,
      description: descripcion,
      url: ruta,
      siteName: sitio.titulo,
      locale: 'es_ES',
      publishedTime: reflexion.publishedAt ?? undefined,
      authors: perfil.nombre ? [perfil.nombre] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: reflexion.title,
      description: descripcion,
    },
  }
}

export default async function ReflexionPage({ params }: Props) {
  const { slug } = await params
  const payload = await getPayload({ config })
  const reflexion = await buscarPublicadaPorSlug(payload, slug)

  if (!reflexion) notFound()

  const [sitio, perfil, vecinas] = await Promise.all([
    obtenerSitio(payload),
    obtenerPerfil(payload),
    obtenerVecinas(payload, reflexion),
  ])

  const url = urlAbsoluta(`/reflexion/${reflexion.slug}`)
  const descripcion = resumirTexto(reflexion.content, 160)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: reflexion.title,
        description: descripcion,
        datePublished: reflexion.publishedAt,
        dateModified: reflexion.publishedAt,
        inLanguage: 'es',
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        url,
        author: { '@type': 'Person', name: perfil.nombre },
        publisher: { '@type': 'Organization', name: sitio.titulo },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: sitio.titulo, item: urlAbsoluta('/') },
          { '@type': 'ListItem', position: 2, name: reflexion.title, item: url },
        ],
      },
    ],
  }

  return (
    <article>
      <RegistrarVisita slug={reflexion.slug} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <Link
        href="/"
        className="text-sm text-tenue underline underline-offset-4 hover:text-texto"
      >
        ← Todas las reflexiones
      </Link>

      <header className="mt-8 border-b border-borde pb-8">
        {reflexion.publishedAt && (
          <time
            dateTime={reflexion.publishedAt}
            className="text-xs uppercase tracking-wider text-tenue"
          >
            {formatearFecha(reflexion.publishedAt)}
          </time>
        )}
        <h1 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">
          {reflexion.title}
        </h1>
      </header>

      {/* JRL: los títulos del markdown se degradan un nivel para no duplicar el h1 del artículo */}
      <div
        className="markdown mt-8"
        dangerouslySetInnerHTML={{
          __html: renderizarMarkdown(reflexion.content, { nivelMinimo: 2 }),
        }}
      />

      <CompartirArticulo slug={reflexion.slug} titulo={reflexion.title} urlSitio={urlSitioPublica()} />

      {(vecinas.anterior || vecinas.siguiente) && (
        <nav
          aria-label="Más reflexiones"
          className="mt-12 grid gap-3 border-t border-borde pt-8 sm:grid-cols-2"
        >
          {vecinas.anterior ? (
            <Link
              href={`/reflexion/${vecinas.anterior.slug}`}
              className="rounded-xl border border-borde p-4 transition-colors hover:bg-realce"
            >
              <span className="text-xs uppercase tracking-wider text-tenue">← Anterior</span>
              <span className="mt-1 block font-medium leading-6">{vecinas.anterior.title}</span>
            </Link>
          ) : (
            <span aria-hidden="true" className="hidden sm:block" />
          )}
          {vecinas.siguiente && (
            <Link
              href={`/reflexion/${vecinas.siguiente.slug}`}
              className="rounded-xl border border-borde p-4 transition-colors hover:bg-realce sm:text-right"
            >
              <span className="text-xs uppercase tracking-wider text-tenue">Siguiente →</span>
              <span className="mt-1 block font-medium leading-6">{vecinas.siguiente.title}</span>
            </Link>
          )}
        </nav>
      )}

      <aside className="mt-14 rounded-2xl border border-borde p-6">
        <p className="text-base font-medium">Recibe la próxima reflexión en tu correo</p>
        <p className="mt-1 text-sm text-tenue">Sin spam. Solo lo que escribo cada día.</p>
        <FormularioSuscripcion className="mt-4" />
      </aside>
    </article>
  )
}

import config from '@payload-config'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import { buscarPublicadaPorSlug } from '@/modelos/consulta'
import { formatearFecha } from '@/modelos/fecha'
import { renderizarMarkdown, textoPlano } from '@/modelos/markdown'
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

  if (!reflexion) return { title: 'Reflexión no encontrada' }

  return {
    title: reflexion.title,
    description: textoPlano(reflexion.content).slice(0, 160),
  }
}

export default async function ReflexionPage({ params }: Props) {
  const { slug } = await params
  const payload = await getPayload({ config })
  const reflexion = await buscarPublicadaPorSlug(payload, slug)

  if (!reflexion) notFound()

  return (
    <article>
      <RegistrarVisita slug={reflexion.slug} />

      <Link
        href="/"
        className="text-sm text-tenue underline underline-offset-4 hover:text-texto"
      >
        ← Todas las reflexiones
      </Link>

      <header className="mt-8 border-b border-borde pb-8">
        <time
          dateTime={reflexion.publishedAt ?? undefined}
          className="text-xs uppercase tracking-wider text-tenue"
        >
          {formatearFecha(reflexion.publishedAt)}
        </time>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">
          {reflexion.title}
        </h1>
      </header>

      <div
        className="markdown mt-8"
        dangerouslySetInnerHTML={{ __html: renderizarMarkdown(reflexion.content) }}
      />

      <aside className="mt-14 rounded-2xl border border-borde p-6">
        <p className="text-base font-medium">Recibe la próxima reflexión en tu correo</p>
        <p className="mt-1 text-sm text-tenue">Sin spam. Solo lo que escribo cada día.</p>
        <FormularioSuscripcion className="mt-4" />
      </aside>
    </article>
  )
}

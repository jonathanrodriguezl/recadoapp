import config from '@payload-config'
import { getPayload } from 'payload'
import { listarPublicadas, obtenerSitio } from '@/modelos/consulta'
import { renderizarMarkdown, resumirTexto } from '@/modelos/markdown'
import { urlAbsoluta, urlSitioPublica } from '@/modelos/sitioUrl'

export const dynamic = 'force-dynamic'

function escaparXml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/** Feed RSS 2.0 con las últimas reflexiones publicadas. */
export async function GET() {
  try {
    const payload = await getPayload({ config })
    const [sitio, reflexiones] = await Promise.all([
      obtenerSitio(payload),
      listarPublicadas(payload, 50),
    ])
    const base = urlSitioPublica()
    const feedUrl = urlAbsoluta('/feed.xml')

    const items = reflexiones
      .map((reflexion) => {
        const url = urlAbsoluta(`/reflexion/${reflexion.slug}`)
        const html = renderizarMarkdown(reflexion.content, { nivelMinimo: 2 }).replace(
          /]]>/g,
          ']]]]><![CDATA[>',
        )
        const pubDate = reflexion.publishedAt
          ? `<pubDate>${new Date(reflexion.publishedAt).toUTCString()}</pubDate>`
          : ''
        return [
          '<item>',
          `<title>${escaparXml(reflexion.title)}</title>`,
          `<link>${escaparXml(url)}</link>`,
          `<guid isPermaLink="true">${escaparXml(url)}</guid>`,
          pubDate,
          `<description>${escaparXml(resumirTexto(reflexion.content, 200))}</description>`,
          `<content:encoded><![CDATA[${html}]]></content:encoded>`,
          '</item>',
        ]
          .filter(Boolean)
          .join('')
      })
      .join('\n')

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom">',
      '<channel>',
      `<title>${escaparXml(sitio.titulo)}</title>`,
      `<link>${escaparXml(base)}</link>`,
      `<description>${escaparXml(sitio.bajada)}</description>`,
      '<language>es</language>',
      `<atom:link href="${escaparXml(feedUrl)}" rel="self" type="application/rss+xml"/>`,
      items,
      '</channel>',
      '</rss>',
    ].join('\n')

    return new Response(xml, {
      headers: {
        'Content-Type': 'application/rss+xml; charset=utf-8',
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    })
  } catch {
    return new Response('Feed no disponible', { status: 503 })
  }
}

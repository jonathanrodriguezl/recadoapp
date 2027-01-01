import config from '@payload-config'
import type { MetadataRoute } from 'next'
import { getPayload } from 'payload'
import { listarPublicadas } from '@/modelos/consulta'
import { urlAbsoluta, urlSitioPublica } from '@/modelos/sitioUrl'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = urlSitioPublica()
  const entradas: MetadataRoute.Sitemap = [
    {
      url: base,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
  ]

  try {
    const payload = await getPayload({ config })
    const reflexiones = await listarPublicadas(payload, 5000)
    for (const reflexion of reflexiones) {
      entradas.push({
        url: urlAbsoluta(`/reflexion/${reflexion.slug}`),
        lastModified: reflexion.publishedAt ? new Date(reflexion.publishedAt) : undefined,
        changeFrequency: 'monthly',
        priority: 0.8,
      })
    }
  } catch {
    // JRL: si la base no responde, el sitemap al menos publica la portada
  }

  return entradas
}

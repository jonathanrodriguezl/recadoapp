import type { MetadataRoute } from 'next'
import { urlAbsoluta, urlSitioPublica } from '@/modelos/sitioUrl'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // JRL: el admin, el editor, las estadísticas, las campañas, la API y los enlaces de seguimiento no se indexan
        disallow: ['/admin', '/escribir', '/estadisticas', '/campanas', '/api/', '/r/'],
      },
    ],
    sitemap: urlAbsoluta('/sitemap.xml'),
    host: urlSitioPublica(),
  }
}

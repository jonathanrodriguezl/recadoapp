import config from '@payload-config'
import { ImageResponse } from 'next/og'
import { getPayload } from 'payload'
import { buscarPublicadaPorSlug, obtenerSitio } from '@/modelos/consulta'
import { urlSitioPublica } from '@/modelos/sitioUrl'

export const alt = 'Reflexión'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/** Imagen Open Graph propia de cada artículo, con su título y la fecha. */
export default async function ImagenArticulo({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  let titulo = 'Reflexión'
  let sitioNombre = 'Reflexiones'
  let fecha = ''
  let host = ''

  try {
    host = new URL(urlSitioPublica()).hostname
    const payload = await getPayload({ config })
    const [reflexion, sitio] = await Promise.all([
      buscarPublicadaPorSlug(payload, slug),
      obtenerSitio(payload),
    ])
    sitioNombre = sitio.titulo
    if (reflexion) {
      titulo = reflexion.title
      if (reflexion.publishedAt) {
        fecha = new Date(reflexion.publishedAt).toLocaleDateString('es', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      }
    }
  } catch {
    // JRL: imagen de respaldo si la base no responde
  }

  const tamanoTitulo = titulo.length > 90 ? 48 : titulo.length > 55 ? 60 : 72

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px',
          background: '#171717',
          color: '#f5f2ec',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: 26,
            letterSpacing: 3,
            textTransform: 'uppercase',
            color: '#facc15',
          }}
        >
          {sitioNombre}
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: tamanoTitulo,
            fontWeight: 700,
            lineHeight: 1.12,
            letterSpacing: -1.5,
            maxWidth: 1040,
          }}
        >
          {titulo}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 24, color: '#b8b3a8' }}>
          <span>{fecha}</span>
          <span>{host}</span>
        </div>
      </div>
    ),
    size,
  )
}

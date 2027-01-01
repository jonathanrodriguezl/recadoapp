import config from '@payload-config'
import { ImageResponse } from 'next/og'
import { getPayload } from 'payload'
import { obtenerSitio } from '@/modelos/consulta'
import { urlSitioPublica } from '@/modelos/sitioUrl'

export const alt = 'Reflexiones diarias'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/** Imagen Open Graph por defecto del sitio (portada y páginas sin imagen propia). */
export default async function ImagenSitio() {
  let titulo = 'Reflexiones'
  let bajada = 'Reflexiones diarias, directo a tu correo.'
  let host = 'localhost'

  try {
    host = new URL(urlSitioPublica()).hostname
    const payload = await getPayload({ config })
    const sitio = await obtenerSitio(payload)
    titulo = sitio.titulo
    bajada = sitio.bajada
  } catch {
    // JRL: si la base no responde al generar la imagen, se usa el texto por defecto
  }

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
            letterSpacing: 4,
            textTransform: 'uppercase',
            color: '#b8b3a8',
          }}
        >
          {host}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div
            style={{
              display: 'flex',
              fontSize: titulo.length > 28 ? 70 : 86,
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: -2,
            }}
          >
            {titulo}
          </div>
          <div style={{ display: 'flex', fontSize: 32, lineHeight: 1.35, color: '#cfc9bd' }}>
            {bajada}
          </div>
        </div>
        <div style={{ display: 'flex', fontSize: 24, color: '#b8b3a8' }}>
          Reflexiones diarias · newsletter
        </div>
      </div>
    ),
    size,
  )
}

import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const dirname = path.dirname(fileURLToPath(import.meta.url))

// JRL: cabeceras de seguridad básicas para todas las rutas (el SSL y el HSTS los termina Vercel)
const CABECERAS_SEGURIDAD = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: {
    root: path.resolve(dirname),
  },
  async headers() {
    return [{ source: '/:ruta*', headers: CABECERAS_SEGURIDAD }]
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })

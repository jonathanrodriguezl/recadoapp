/** URL pública canónica del sitio, sin barra final. */
export function urlSitioPublica(): string {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'http://localhost:3000')
  return base.replace(/\/+$/, '')
}

/** Convierte una ruta interna en URL absoluta sobre el dominio canónico. */
export function urlAbsoluta(ruta: string): string {
  const base = urlSitioPublica()
  if (!ruta || ruta === '/') return base
  return `${base}${ruta.startsWith('/') ? ruta : `/${ruta}`}`
}

import type { Origen, Red } from './origen.ts'

export type CampoCopy = 'linkedin' | 'x_twitter' | 'instagram_facebook' | 'threads'

export interface RedCompartir {
  clave: Red
  nombre: string
  campo: CampoCopy
}

/** Selector de red del panel de compartir: Instagram y Facebook comparten el mismo copy pero cada uno tiene su enlace. */
export const REDES_COMPARTIR: RedCompartir[] = [
  { clave: 'linkedin', nombre: 'LinkedIn', campo: 'linkedin' },
  { clave: 'x', nombre: 'X / Twitter', campo: 'x_twitter' },
  { clave: 'instagram', nombre: 'Instagram', campo: 'instagram_facebook' },
  { clave: 'facebook', nombre: 'Facebook', campo: 'instagram_facebook' },
  { clave: 'threads', nombre: 'Threads', campo: 'threads' },
]

/** Enlace corto propio que registra el clic y redirige al artículo con UTM. */
export function enlaceSeguimiento(urlSitio: string, slug: string, red: Red): string {
  const base = urlSitio.replace(/\/+$/, '')
  return `${base}/r/${encodeURIComponent(slug)}/${red}`
}

/** URL final del artículo con parámetros UTM cuando el origen es una red. */
export function enlaceArticuloConUtm(urlSitio: string, slug: string, origen: Origen): string {
  const base = `${urlSitio.replace(/\/+$/, '')}/reflexion/${encodeURIComponent(slug)}`
  if (origen === 'directo' || origen === 'referido' || origen === 'otro') return base
  return `${base}?utm_source=${origen}&utm_medium=social&utm_campaign=${encodeURIComponent(slug)}`
}

/** Texto listo para pegar en una red: copy + enlace de seguimiento. */
export function textoParaCompartir(copy: string, enlace: string): string {
  const texto = copy.trim()
  return texto ? `${texto}\n\n${enlace}` : enlace
}

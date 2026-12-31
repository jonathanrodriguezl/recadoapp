/** Redes desde las que se comparte una reflexión. Se usan como utm_source y como valor de tracking. */
export const REDES = ['linkedin', 'x', 'instagram', 'facebook', 'threads'] as const
export type Red = (typeof REDES)[number]

/** Orígenes posibles de una visita o de un suscriptor. */
export const ORIGENES = [...REDES, 'directo', 'referido', 'otro'] as const
export type Origen = (typeof ORIGENES)[number]

export const ETIQUETAS_ORIGEN: Record<Origen, string> = {
  linkedin: 'LinkedIn',
  x: 'X / Twitter',
  instagram: 'Instagram',
  facebook: 'Facebook',
  threads: 'Threads',
  directo: 'Directo',
  referido: 'Otro sitio',
  otro: 'Otro',
}

export const OPCIONES_ORIGEN = ORIGENES.map((valor) => ({
  label: ETIQUETAS_ORIGEN[valor],
  value: valor,
}))

export function esRed(valor: unknown): valor is Red {
  return typeof valor === 'string' && (REDES as readonly string[]).includes(valor)
}

export function normalizarOrigen(valor: unknown): Origen {
  return typeof valor === 'string' && (ORIGENES as readonly string[]).includes(valor)
    ? (valor as Origen)
    : 'directo'
}

/** Deduce el origen a partir del referrer del navegador; null si no hay referrer útil. */
export function origenDesdeReferrer(referrer: string, hostActual = ''): Origen | null {
  if (!referrer) return null
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, '')
    if (!host) return null
    if (hostActual && host === hostActual.replace(/^www\./, '')) return null

    if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) return 'linkedin'
    if (
      host === 'x.com' ||
      host.endsWith('.x.com') ||
      host === 'twitter.com' ||
      host.endsWith('.twitter.com')
    ) {
      return 'x'
    }
    if (host === 'instagram.com' || host.endsWith('.instagram.com')) return 'instagram'
    if (host === 'facebook.com' || host.endsWith('.facebook.com')) return 'facebook'
    if (
      host === 'threads.net' ||
      host.endsWith('.threads.net') ||
      host === 'threads.com' ||
      host.endsWith('.threads.com')
    ) {
      return 'threads'
    }
    return 'referido'
  } catch {
    return null
  }
}

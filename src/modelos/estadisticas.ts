import { ORIGENES, normalizarOrigen, type Origen } from './origen.ts'

export interface VisitaMin {
  tipo?: unknown
  red?: unknown
  slug?: unknown
}

export interface SuscriptorMin {
  active?: unknown
  source?: unknown
  sourceSlug?: unknown
}

export interface FilaRed {
  origen: Origen
  paginas: number
  clics: number
  suscriptores: number
}

export interface FilaReflexion {
  slug: string
  paginas: number
  clics: number
  suscriptores: number
}

export interface ResumenEstadisticas {
  totales: { paginas: number; clics: number; suscriptores: number }
  porRed: FilaRed[]
  porReflexion: FilaReflexion[]
}

/** Suma visitas, clics y suscriptores activos por red y por reflexión. */
export function agregarEstadisticas(
  visitas: VisitaMin[],
  suscriptores: SuscriptorMin[],
): ResumenEstadisticas {
  const porRed = new Map<Origen, FilaRed>(
    ORIGENES.map((origen) => [origen, { origen, paginas: 0, clics: 0, suscriptores: 0 }]),
  )
  const porReflexion = new Map<string, FilaReflexion>()
  const totales = { paginas: 0, clics: 0, suscriptores: 0 }

  const filaReflexion = (slug: string): FilaReflexion => {
    let fila = porReflexion.get(slug)
    if (!fila) {
      fila = { slug, paginas: 0, clics: 0, suscriptores: 0 }
      porReflexion.set(slug, fila)
    }
    return fila
  }

  for (const visita of visitas) {
    const fila = porRed.get(normalizarOrigen(visita.red))
    if (!fila) continue
    const slug = typeof visita.slug === 'string' ? visita.slug : ''

    if (visita.tipo === 'clic') {
      fila.clics++
      totales.clics++
      if (slug) filaReflexion(slug).clics++
    } else {
      fila.paginas++
      totales.paginas++
      if (slug) filaReflexion(slug).paginas++
    }
  }

  for (const suscriptor of suscriptores) {
    if (suscriptor.active !== true) continue
    const fila = porRed.get(normalizarOrigen(suscriptor.source))
    if (fila) fila.suscriptores++
    totales.suscriptores++

    const slug = typeof suscriptor.sourceSlug === 'string' ? suscriptor.sourceSlug : ''
    if (slug) filaReflexion(slug).suscriptores++
  }

  return {
    totales,
    porRed: [...porRed.values()],
    porReflexion: [...porReflexion.values()].sort(
      (a, b) =>
        b.paginas + b.clics + b.suscriptores - (a.paginas + a.clics + a.suscriptores),
    ),
  }
}

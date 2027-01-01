import { esEstadoCampana, type EstadoCampana } from '@/modelos/estadoCampana'

/** Campaña en la forma que usa el panel (REST o API local). */
export interface Campana {
  id: string | number
  asunto: string
  contenido: string
  estado: EstadoCampana
  enviadaAt: string | null
  totalDestinatarios: number
  totalEnviados: number
  totalFallidos: number
  errorEnvio: string
  updatedAt: string
}

function aTexto(valor: unknown): string {
  return typeof valor === 'string' ? valor : ''
}

function aNumero(valor: unknown): number {
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : 0
}

function aIso(valor: unknown): string | null {
  if (typeof valor === 'string') return valor
  if (valor instanceof Date) return valor.toISOString()
  return null
}

/** Normaliza un documento de Payload (REST o API local) a la forma que usa el panel. */
export function aCampana(doc: unknown): Campana {
  const d = (doc ?? {}) as Record<string, unknown>
  return {
    id: d.id as string | number,
    asunto: aTexto(d.asunto),
    contenido: aTexto(d.contenido),
    estado: esEstadoCampana(d.estado) ? d.estado : 'borrador',
    enviadaAt: aIso(d.enviadaAt),
    totalDestinatarios: aNumero(d.totalDestinatarios),
    totalEnviados: aNumero(d.totalEnviados),
    totalFallidos: aNumero(d.totalFallidos),
    errorEnvio: aTexto(d.errorEnvio),
    updatedAt: aIso(d.updatedAt) || aIso(d.createdAt) || new Date().toISOString(),
  }
}

/** Inserta o actualiza una campaña en la lista y la deja ordenada por fecha de edición descendente. */
export function upsertCampana(lista: Campana[], campana: Campana): Campana[] {
  const otras = lista.filter((c) => c.id !== campana.id)
  return [campana, ...otras].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

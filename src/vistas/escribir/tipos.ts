import type { KitRedes } from '@/modelos/kit'
import { normalizarKit } from '@/modelos/kit'
import type { CopiasRedes } from '@/modelos/publicacion'

export type { CopiasRedes }

export interface Reflexion {
  id: string | number
  title: string
  slug: string
  content: string
  /** Resumen corto generado por IA para la imagen de redes. */
  resumen: string
  /** Kit «Una idea → todo» (reel, carrusel, hilo X, WhatsApp, audio). */
  kit: KitRedes | null
  status: 'draft' | 'published'
  /** true solo si la versión publicada está al día (sin un borrador posterior pendiente). */
  publicada: boolean
  socialCopies: CopiasRedes
  updatedAt: string
  publishedAt: string | null
}

export const COPIAS_VACIAS: CopiasRedes = {
  linkedin: '',
  x_twitter: '',
  instagram_facebook: '',
  threads: '',
}

function aTexto(valor: unknown): string {
  return typeof valor === 'string' ? valor : ''
}

function aIso(valor: unknown): string {
  if (typeof valor === 'string') return valor
  if (valor instanceof Date) return valor.toISOString()
  return ''
}

/** Normaliza un documento de Payload (REST o API local) a la forma que usa el editor. */
export function aReflexion(doc: unknown): Reflexion {
  const d = (doc ?? {}) as Record<string, unknown>
  const copias = (d.socialCopies ?? {}) as Record<string, unknown>
  const status = d.status === 'published' ? 'published' : 'draft'
  const estadoInterno = d._status === 'published' ? 'published' : 'draft'

  return {
    id: d.id as string | number,
    title: aTexto(d.title),
    slug: aTexto(d.slug),
    content: aTexto(d.content),
    resumen: aTexto(d.resumen),
    kit: normalizarKit(d.kit),
    status,
    publicada: status === 'published' && estadoInterno === 'published',
    socialCopies: {
      linkedin: aTexto(copias.linkedin),
      x_twitter: aTexto(copias.x_twitter),
      instagram_facebook: aTexto(copias.instagram_facebook),
      threads: aTexto(copias.threads),
    },
    updatedAt: aIso(d.updatedAt) || aIso(d.createdAt) || new Date().toISOString(),
    publishedAt: aIso(d.publishedAt) || null,
  }
}

/** Inserta o actualiza una reflexión en la lista y la deja ordenada por fecha de edición descendente. */
export function upsertReflexion(lista: Reflexion[], reflexion: Reflexion): Reflexion[] {
  const otras = lista.filter((r) => r.id !== reflexion.id)
  return [reflexion, ...otras].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

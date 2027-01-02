import { ACENTO_POR_DEFECTO, normalizarHex } from './color.ts'

import type { Payload } from 'payload'

export interface ReflexionDeLectura {
  id: string | number
  title: string
  slug: string
  content: string
  publishedAt: string | null
}

function aLectura(doc: unknown): ReflexionDeLectura | null {
  const d = doc as Record<string, unknown>
  if (typeof d?.title !== 'string' || typeof d?.slug !== 'string' || typeof d?.content !== 'string') {
    return null
  }
  return {
    id: typeof d.id === 'string' || typeof d.id === 'number' ? d.id : String(d.id ?? ''),
    title: d.title,
    slug: d.slug,
    content: d.content,
    publishedAt: typeof d.publishedAt === 'string' ? d.publishedAt : null,
  }
}

/** Reflexiones visibles al público: publicadas de verdad, sin borradores ni versiones pendientes. */
export async function listarPublicadas(payload: Payload, limite = 50): Promise<ReflexionDeLectura[]> {
  const { docs } = await payload.find({
    collection: 'reflections',
    where: {
      status: { equals: 'published' },
      _status: { equals: 'published' },
    },
    sort: '-publishedAt',
    limit: limite,
    depth: 0,
    overrideAccess: false,
  })

  return docs.map(aLectura).filter((r): r is ReflexionDeLectura => r !== null)
}

export async function buscarPublicadaPorSlug(
  payload: Payload,
  slug: string,
): Promise<ReflexionDeLectura | null> {
  const { docs } = await payload.find({
    collection: 'reflections',
    where: {
      slug: { equals: slug },
      status: { equals: 'published' },
      _status: { equals: 'published' },
    },
    limit: 1,
    depth: 0,
    overrideAccess: false,
  })

  return docs.length > 0 ? aLectura(docs[0]) : null
}

export interface SitioPublico {
  titulo: string
  bajada: string
  acento: string
}

const TITULO_SITIO_POR_DEFECTO = 'Reflexiones'
const BAJADA_SITIO_POR_DEFECTO =
  'Una idea al día, escrita sin prisa. Déjame tu correo y te llega directo.'

const SITIO_POR_DEFECTO: SitioPublico = {
  titulo: TITULO_SITIO_POR_DEFECTO,
  bajada: BAJADA_SITIO_POR_DEFECTO,
  acento: ACENTO_POR_DEFECTO,
}

/** Título y bajada del sitio configurables desde el admin; si no hay nada guardado, usa los valores por defecto. */
export async function obtenerSitio(payload: Payload): Promise<SitioPublico> {
  try {
    const sitio = await payload.findGlobal({
      slug: 'sitio',
      depth: 0,
      overrideAccess: false,
    })
    const s = (sitio ?? {}) as unknown as Record<string, unknown>
    const titulo = aTexto(s.titulo) || SITIO_POR_DEFECTO.titulo
    const bajada = aTexto(s.bajada) || SITIO_POR_DEFECTO.bajada
    const acento = normalizarHex(s.acento) ?? ACENTO_POR_DEFECTO
    return { titulo, bajada, acento }
  } catch {
    return SITIO_POR_DEFECTO
  }
}

export interface PerfilPublico {
  nombre: string
  frase: string
  bio: string
  foto: string
  enlace: string
  textoEnlace: string
}

export interface EventoProximo {
  id: string | number
  titulo: string
  descripcion: string
  fecha: string
  lugar: string
  enlace: string
}

function aTexto(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim() : ''
}

const PERFIL_POR_DEFECTO: PerfilPublico = {
  nombre: 'Reflexiones',
  frase: '',
  bio: '',
  foto: '',
  enlace: '',
  textoEnlace: 'Conocer más',
}

/** Perfil público del autor; si todavía no se configuró, devuelve valores por defecto. */
export async function obtenerPerfil(payload: Payload): Promise<PerfilPublico> {
  try {
    const perfil = await payload.findGlobal({
      slug: 'perfil',
      depth: 0,
      overrideAccess: false,
    })
    const p = (perfil ?? {}) as unknown as Record<string, unknown>
    return {
      nombre: aTexto(p.nombre) || PERFIL_POR_DEFECTO.nombre,
      frase: aTexto(p.frase),
      bio: aTexto(p.bio),
      foto: aTexto(p.foto),
      enlace: aTexto(p.enlace),
      textoEnlace: aTexto(p.textoEnlace) || 'Conocer más',
    }
  } catch {
    return PERFIL_POR_DEFECTO
  }
}

function aEvento(doc: unknown): EventoProximo | null {
  const d = (doc ?? {}) as Record<string, unknown>
  const titulo = aTexto(d.titulo)
  const fecha = aTexto(d.fecha)
  if (!titulo || !fecha) return null
  return {
    id: typeof d.id === 'string' || typeof d.id === 'number' ? d.id : String(d.id ?? ''),
    titulo,
    descripcion: aTexto(d.descripcion),
    fecha,
    lugar: aTexto(d.lugar),
    enlace: aTexto(d.enlace),
  }
}

/** Próximos eventos activos ordenados por fecha ascendente. */
export async function listarProximosEventos(
  payload: Payload,
  limite = 3,
): Promise<EventoProximo[]> {
  try {
    const { docs } = await payload.find({
      collection: 'eventos',
      where: {
        activo: { equals: true },
        fecha: { greater_than_equal: new Date().toISOString() },
      },
      sort: 'fecha',
      limit: limite,
      depth: 0,
      overrideAccess: false,
    })
    return docs.map(aEvento).filter((evento): evento is EventoProximo => evento !== null)
  } catch {
    return []
  }
}

export interface VecinasReflexion {
  anterior: ReflexionDeLectura | null
  siguiente: ReflexionDeLectura | null
}

/** Reflexión publicada inmediatamente anterior (más vieja) y siguiente (más nueva) por fecha de publicación. */
export async function obtenerVecinas(
  payload: Payload,
  actual: ReflexionDeLectura,
): Promise<VecinasReflexion> {
  if (!actual.publishedAt) return { anterior: null, siguiente: null }

  const base = {
    status: { equals: 'published' },
    _status: { equals: 'published' },
  }

  try {
    const [anteriores, siguientes] = await Promise.all([
      payload.find({
        collection: 'reflections',
        where: { ...base, publishedAt: { less_than: actual.publishedAt } },
        sort: '-publishedAt',
        limit: 1,
        depth: 0,
        overrideAccess: false,
      }),
      payload.find({
        collection: 'reflections',
        where: { ...base, publishedAt: { greater_than: actual.publishedAt } },
        sort: 'publishedAt',
        limit: 1,
        depth: 0,
        overrideAccess: false,
      }),
    ])

    const anterior = anteriores.docs.length > 0 ? aLectura(anteriores.docs[0]) : null
    const siguiente = siguientes.docs.length > 0 ? aLectura(siguientes.docs[0]) : null
    return { anterior, siguiente }
  } catch {
    return { anterior: null, siguiente: null }
  }
}

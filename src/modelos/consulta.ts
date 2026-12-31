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

export interface PerfilPublico {
  nombre: string
  frase: string
  bio: string
  foto: string
  enlace: string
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

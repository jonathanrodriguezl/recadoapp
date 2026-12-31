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

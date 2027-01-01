import config from '@payload-config'
import { getPayload } from 'payload'
import { buscarPublicadaPorSlug } from '@/modelos/consulta'
import { normalizarOrigen } from '@/modelos/origen'

/** Registra una visita de página al artículo (lo llama RegistrarVisita una vez por sesión). */
export async function POST(req: Request) {
  let cuerpo: unknown
  try {
    cuerpo = await req.json()
  } catch {
    return Response.json({ ok: false }, { status: 400 })
  }

  const datos = (cuerpo ?? {}) as { slug?: unknown; red?: unknown; referrer?: unknown }
  const slug = typeof datos.slug === 'string' ? datos.slug.trim() : ''
  if (!slug) return Response.json({ ok: false }, { status: 400 })

  try {
    const payload = await getPayload({ config })
    const reflexion = await buscarPublicadaPorSlug(payload, slug)
    if (!reflexion) return Response.json({ ok: false }, { status: 404 })

    await payload.create({
      collection: 'visits',
      data: {
        tipo: 'pagina',
        red: normalizarOrigen(datos.red),
        slug: reflexion.slug,
        referrer: typeof datos.referrer === 'string' ? datos.referrer.slice(0, 500) : '',
      },
      overrideAccess: true,
    })
    return Response.json({ ok: true })
  } catch (error) {
    // JRL: solo el mensaje, sin detalles de la consulta
    console.error('[tracking]', error instanceof Error ? error.message : 'error desconocido')
    return Response.json({ ok: false }, { status: 500 })
  }
}

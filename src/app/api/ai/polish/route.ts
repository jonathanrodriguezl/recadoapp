import config from '@payload-config'
import { getPayload } from 'payload'
import { pulirTexto } from '@/controladores/pulir'

const MAX_CARACTERES = 60_000

export async function POST(req: Request) {
  const payload = await getPayload({ config })

  const { user } = await payload.auth({ headers: req.headers })
  if (!user) {
    return Response.json({ error: 'No autorizado.' }, { status: 401 })
  }

  let cuerpo: unknown
  try {
    cuerpo = await req.json()
  } catch {
    return Response.json({ error: 'Solicitud inválida.' }, { status: 400 })
  }

  const datos = (cuerpo ?? {}) as { title?: unknown; content?: unknown }
  const title = typeof datos.title === 'string' ? datos.title.trim().slice(0, 300) : ''
  const content = typeof datos.content === 'string' ? datos.content : ''

  if (content.trim() === '') {
    return Response.json({ error: 'Escribe algo antes de pulir.' }, { status: 400 })
  }
  if (content.length > MAX_CARACTERES) {
    return Response.json(
      { error: `El texto es muy largo (máximo ${MAX_CARACTERES.toLocaleString('es')} caracteres).` },
      { status: 413 },
    )
  }

  try {
    const propuesta = await pulirTexto({ title, content })
    return Response.json(propuesta)
  } catch (error) {
    payload.logger.error(
      `[pulir] ${error instanceof Error ? error.message : String(error)}`,
    )
    return Response.json(
      { error: 'No se pudo pulir el texto. Intenta de nuevo en un momento.' },
      { status: 502 },
    )
  }
}

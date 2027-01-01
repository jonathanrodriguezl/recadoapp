import config from '@payload-config'
import { getPayload } from 'payload'
import { ErrorCampana, enviarCampana } from '@/controladores/campanas'

// JRL: el envío por tandas puede tardar; en Vercel Pro la función puede durar hasta 300 s
export const maxDuration = 300

const ESTADO_HTTP: Record<ErrorCampana['codigo'], number> = {
  no_encontrada: 404,
  estado_invalido: 409,
  sin_clave: 400,
  sin_contenido: 400,
  sin_destinatarios: 400,
}

/** POST { id }: envía una campaña a todos los suscriptores activos (solo con sesión). */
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

  const idRecibido = (cuerpo ?? {}) as { id?: unknown }
  const id =
    typeof idRecibido.id === 'number'
      ? idRecibido.id
      : typeof idRecibido.id === 'string' && /^\d+$/.test(idRecibido.id.trim())
        ? Number(idRecibido.id.trim())
        : null
  if (id === null || !Number.isInteger(id) || id <= 0) {
    return Response.json({ error: 'Falta el identificador de la campaña.' }, { status: 400 })
  }

  try {
    const campana = await enviarCampana(payload, id)
    if (campana.estado === 'error') {
      return Response.json({ ok: false, error: campana.errorEnvio, campana }, { status: 500 })
    }
    return Response.json({ ok: true, campana })
  } catch (error) {
    if (error instanceof ErrorCampana) {
      return Response.json({ ok: false, error: error.message }, { status: ESTADO_HTTP[error.codigo] })
    }
    payload.logger.error(
      `[campañas] No se pudo enviar la campaña ${id}: ${error instanceof Error ? error.message : String(error)}`,
    )
    return Response.json(
      { ok: false, error: 'No se pudo enviar la campaña. Intenta de nuevo en un momento.' },
      { status: 500 },
    )
  }
}

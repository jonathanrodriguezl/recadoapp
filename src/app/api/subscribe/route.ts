import config from '@payload-config'
import { getPayload } from 'payload'
import { normalizarCorreo, suscribir } from '@/controladores/suscribir'

export async function POST(req: Request) {
  let cuerpo: unknown
  try {
    cuerpo = await req.json()
  } catch {
    return Response.json({ error: 'Solicitud inválida.' }, { status: 400 })
  }

  const correo = normalizarCorreo((cuerpo as { email?: unknown } | null)?.email)
  if (!correo) {
    return Response.json({ error: 'Escribe un correo válido.' }, { status: 400 })
  }

  try {
    const payload = await getPayload({ config })
    await suscribir(payload, correo)
    // JRL: siempre respondemos igual, exista o no el correo, para no filtrar la lista de suscriptores
    return Response.json({ ok: true })
  } catch (error) {
    console.error('[suscripción]', error)
    return Response.json(
      { error: 'No pudimos guardar tu correo. Intenta de nuevo.' },
      { status: 500 },
    )
  }
}

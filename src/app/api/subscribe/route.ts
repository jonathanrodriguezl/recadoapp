import config from '@payload-config'
import { getPayload } from 'payload'
import { normalizarCorreo, suscribir } from '@/controladores/suscribir'

/** Lee una cookie del encabezado sin dependencias. */
function leerCookie(cabecera: string, nombre: string): string {
  for (const parte of cabecera.split(';')) {
    const separador = parte.indexOf('=')
    if (separador === -1) continue
    if (parte.slice(0, separador).trim() !== nombre) continue
    const valor = parte.slice(separador + 1).trim()
    try {
      return decodeURIComponent(valor)
    } catch {
      return valor
    }
  }
  return ''
}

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

  // JRL: la cookie de primer toque la ponen /r/[slug]/[red] o RegistrarVisita al llegar desde una red
  const galletas = req.headers.get('cookie') ?? ''
  const origen = {
    source: leerCookie(galletas, 'recado_origen'),
    sourceSlug: leerCookie(galletas, 'recado_origen_slug'),
  }

  try {
    const payload = await getPayload({ config })
    await suscribir(payload, correo, origen)
    // JRL: siempre respondemos igual, exista o no el correo, para no filtrar la lista de suscriptores
    return Response.json({ ok: true })
  } catch (error) {
    // JRL: no volcamos el error completo (puede traer SQL con el correo); solo el mensaje
    console.error('[suscripción]', error instanceof Error ? error.message : 'error desconocido')
    return Response.json(
      { error: 'No pudimos guardar tu correo. Intenta de nuevo.' },
      { status: 500 },
    )
  }
}

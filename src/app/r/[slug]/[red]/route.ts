import config from '@payload-config'
import { getPayload } from 'payload'
import { enlaceArticuloConUtm } from '@/modelos/compartir'
import { buscarPublicadaPorSlug } from '@/modelos/consulta'
import { esRed } from '@/modelos/origen'
import { urlSitioPublica } from '@/modelos/sitioUrl'

export const dynamic = 'force-dynamic'

const UN_MES_EN_SEGUNDOS = 60 * 60 * 24 * 30

// JRL: los bots y previsualizadores de redes no cuentan como clics reales
const BOT_REGEX =
  /bot|crawler|spider|preview|facebookexternalhit|whatsapp|telegram|slackbot|discord|linkedinbot|twitterbot|embedly|quora link preview|pinterest/i

/**
 * Enlace corto de compartir: registra el clic por red, deja la cookie de primer toque
 * y redirige al artículo con utm_source para que cualquier analítica externa también lo vea.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string; red: string }> },
) {
  const { slug, red } = await params
  // JRL: usamos siempre el dominio canónico configurado, nunca el Host de la petición
  const origenUrl = urlSitioPublica()
  const aInicio = new URL('/', origenUrl)

  if (!esRed(red)) return Response.redirect(aInicio, 302)

  const payload = await getPayload({ config })
  const reflexion = await buscarPublicadaPorSlug(payload, slug)
  if (!reflexion) return Response.redirect(aInicio, 302)

  const usuarioAgente = req.headers.get('user-agent') ?? ''
  try {
    if (!BOT_REGEX.test(usuarioAgente)) {
      await payload.create({
        collection: 'visits',
        data: {
          tipo: 'clic',
          red,
          slug: reflexion.slug,
          referrer: (req.headers.get('referer') ?? '').slice(0, 500),
        },
        overrideAccess: true,
      })
    }
  } catch (error) {
    // JRL: si falla el registro no rompemos el enlace; igual redirigimos al artículo
    payload.logger.error(
      `[tracking] no se pudo registrar el clic: ${error instanceof Error ? error.message : String(error)}`,
    )
  }

  const destino = enlaceArticuloConUtm(origenUrl, reflexion.slug, red)
  const esHttps = origenUrl.startsWith('https://')
  const atributos = `Path=/; Max-Age=${UN_MES_EN_SEGUNDOS}; SameSite=Lax${esHttps ? '; Secure' : ''}`

  const cabeceras = new Headers()
  cabeceras.set('Location', destino)
  cabeceras.set('Cache-Control', 'no-store')
  cabeceras.append('Set-Cookie', `recado_origen=${red}; ${atributos}`)
  cabeceras.append(
    'Set-Cookie',
    `recado_origen_slug=${encodeURIComponent(reflexion.slug)}; ${atributos}`,
  )

  return new Response(null, { status: 302, headers: cabeceras })
}

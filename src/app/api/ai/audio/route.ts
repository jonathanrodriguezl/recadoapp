import config from '@payload-config'
import { getPayload } from 'payload'

export const maxDuration = 120

const MAX_CARACTERES = 30_000
const BUCKET = 'recadoapp'

function nombreSeguro(valor: string): string {
  return (
    valor
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'reflexion'
  )
}

/**
 * POST { texto, slug }: narra el texto con ElevenLabs usando la voz configurada en el servidor
 * y sube el MP3 a Supabase Storage. Solo con sesión.
 */
export async function POST(req: Request) {
  const payload = await getPayload({ config })

  const { user } = await payload.auth({ headers: req.headers })
  if (!user) return Response.json({ error: 'No autorizado.' }, { status: 401 })

  let cuerpo: unknown
  try {
    cuerpo = await req.json()
  } catch {
    return Response.json({ error: 'Solicitud inválida.' }, { status: 400 })
  }

  const datos = (cuerpo ?? {}) as { texto?: unknown; slug?: unknown }
  const texto = typeof datos.texto === 'string' ? datos.texto.trim() : ''
  const slug = typeof datos.slug === 'string' ? datos.slug : 'reflexion'

  if (!texto) return Response.json({ error: 'No hay texto para narrar.' }, { status: 400 })
  if (texto.length > MAX_CARACTERES) {
    return Response.json(
      { error: `El texto es muy largo para narrar (máximo ${MAX_CARACTERES.toLocaleString('es')} caracteres).` },
      { status: 413 },
    )
  }

  const clave = process.env.ELEVENLABS_API_KEY
  const voz = process.env.ELEVENLABS_VOICE_ID
  if (!clave || !voz) {
    return Response.json(
      {
        error:
          'Falta configurar tu voz: agregá ELEVENLABS_API_KEY y ELEVENLABS_VOICE_ID en las variables de entorno del servidor.',
      },
      { status: 400 },
    )
  }

  const modelo = process.env.ELEVENLABS_MODEL_ID?.trim() || 'eleven_multilingual_v2'

  try {
    const respuesta = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voz)}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': clave,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({ text: texto, model_id: modelo }),
        signal: AbortSignal.timeout(90_000),
      },
    )

    if (!respuesta.ok) {
      const detalle = (await respuesta.text().catch(() => '')).slice(0, 200)
      payload.logger.error(`[audio] ElevenLabs respondió ${respuesta.status}: ${detalle}`)
      return Response.json(
        {
          error:
            respuesta.status === 401
              ? 'ElevenLabs rechazó la clave (ELEVENLABS_API_KEY).'
              : `ElevenLabs no pudo generar el audio (${respuesta.status}).`,
        },
        { status: 502 },
      )
    }

    const audio = Buffer.from(await respuesta.arrayBuffer())
    if (audio.length === 0) {
      return Response.json({ error: 'ElevenLabs devolvió un audio vacío.' }, { status: 502 })
    }

    const supabaseUrl = (process.env.SUPABASE_URL ?? '').replace(/\/+$/, '')
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!supabaseUrl || !serviceKey) {
      return Response.json(
        {
          error:
            'Falta configurar SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY para guardar el audio.',
        },
        { status: 400 },
      )
    }

    const ruta = `audio/${nombreSeguro(slug)}-${Date.now()}.mp3`
    const subida = await fetch(`${supabaseUrl}/storage/v1/object/${BUCKET}/${ruta}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
        'Content-Type': 'audio/mpeg',
        'x-upsert': 'true',
      },
      body: audio,
      signal: AbortSignal.timeout(30_000),
    })

    if (!subida.ok) {
      const detalle = (await subida.text().catch(() => '')).slice(0, 200)
      payload.logger.error(`[audio] Supabase Storage respondió ${subida.status}: ${detalle}`)
      return Response.json({ error: 'No se pudo guardar el audio generado.' }, { status: 502 })
    }

    return Response.json({
      audioUrl: `${supabaseUrl}/storage/v1/object/public/${BUCKET}/${ruta}`,
    })
  } catch (error) {
    payload.logger.error(
      `[audio] ${error instanceof Error ? error.message : String(error)}`,
    )
    return Response.json(
      { error: 'No se pudo generar el audio. Intenta de nuevo en un momento.' },
      { status: 502 },
    )
  }
}

import type { Payload } from 'payload'
import { Resend } from 'resend'
import { plantillaCorreo } from './correo'
import { renderizarMarkdown } from './markdown'

export interface CopiasRedes {
  linkedin: string
  x_twitter: string
  instagram_facebook: string
  threads: string
}

export interface ReflexionPublicada {
  id: string | number
  title: string
  slug: string
  content: string
  socialCopies?: Partial<CopiasRedes> | null
}

/** URL pública y absoluta del artículo, lista para correos y redes. */
export function urlPublica(slug: string): string {
  const base = (
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'http://localhost:3000')
  ).replace(/\/+$/, '')

  return `${base}/reflexion/${slug}`
}

/**
 * Dispara newsletter y webhook social. Nunca lanza: un fallo de Resend o del webhook
 * no debe tumbar la publicación ya guardada; queda en los logs de Payload.
 */
export async function notificarPublicacion(payload: Payload, doc: ReflexionPublicada): Promise<void> {
  const tareas = [
    { nombre: 'newsletter', ejecutar: () => enviarNewsletter(payload, doc) },
    { nombre: 'webhook', ejecutar: () => enviarWebhook(doc) },
  ]

  const resultados = await Promise.allSettled(tareas.map((t) => t.ejecutar()))
  resultados.forEach((resultado, i) => {
    if (resultado.status === 'rejected') {
      const motivo =
        resultado.reason instanceof Error ? resultado.reason.message : String(resultado.reason)
      payload.logger.error(`[publicación] Falló ${tareas[i].nombre}: ${motivo}`)
    }
  })
}

async function enviarNewsletter(payload: Payload, doc: ReflexionPublicada): Promise<void> {
  const clave = process.env.RESEND_API_KEY
  if (!clave) {
    payload.logger.warn('[publicación] Sin RESEND_API_KEY: no se envía la newsletter')
    return
  }

  const suscriptores = await payload.find({
    collection: 'subscribers',
    where: { active: { equals: true } },
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })

  const destinatarios = suscriptores.docs
    .map((s) => (typeof s.email === 'string' ? s.email : ''))
    .filter((correo) => correo.length > 0)

  if (destinatarios.length === 0) return

  const resend = new Resend(clave)
  const url = urlPublica(doc.slug)
  const html = plantillaCorreo({
    titulo: doc.title,
    contenidoHtml: renderizarMarkdown(doc.content),
    url,
  })
  const from = process.env.NEWSLETTER_FROM ?? 'Reflexiones <onboarding@resend.dev>'

  let fallidos = 0

  // JRL: en tandas de 10 para no abrir cientos de conexiones a la vez
  for (let i = 0; i < destinatarios.length; i += 10) {
    const tanda = destinatarios.slice(i, i + 10)
    const envios = await Promise.all(
      tanda.map((to) => resend.emails.send({ from, to, subject: doc.title, html })),
    )
    fallidos += envios.filter((envio) => Boolean(envio.error)).length
  }

  if (fallidos > 0) {
    throw new Error(`Resend rechazó ${fallidos} de ${destinatarios.length} envíos`)
  }
}

async function enviarWebhook(doc: ReflexionPublicada): Promise<void> {
  const url = process.env.SOCIAL_WEBHOOK_URL
  if (!url) return

  const socialCopies: CopiasRedes = {
    linkedin: '',
    x_twitter: '',
    instagram_facebook: '',
    threads: '',
    ...(doc.socialCopies ?? {}),
  }

  const respuesta = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: doc.title,
      content: doc.content,
      url: urlPublica(doc.slug),
      socialCopies,
    }),
    signal: AbortSignal.timeout(15_000),
  })

  if (!respuesta.ok) {
    throw new Error(`El webhook respondió ${respuesta.status}`)
  }
}

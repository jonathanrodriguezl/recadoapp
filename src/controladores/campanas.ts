import type { Payload } from 'payload'
import { Resend } from 'resend'
import type { CreateBatchOptions, ErrorResponse } from 'resend'
import { obtenerSitio } from '../modelos/consulta.ts'
import { plantillaCampana } from '../modelos/correo.ts'
import { sePuedeEnviar } from '../modelos/estadoCampana.ts'
import { renderizarMarkdown, textoPlano } from '../modelos/markdown.ts'

// JRL: la API por lotes de Resend acepta hasta 100 correos por pedido y cuenta como un solo pedido frente al límite de frecuencia
export const TAMANO_TANDA = 100
const INTENTOS_POR_TANDA = 3
const PAUSA_REINTENTO_MS = 1_500
// JRL: Resend admite 10 pedidos por segundo por equipo; dejamos margen para la newsletter que dispara cada publicación
const RITMO_TANDA_MS = 200
// JRL: la ruta puede durar hasta 300 s (maxDuration); nos detenemos antes para guardar el estado real de la campaña
const LIMITE_TIEMPO_MS = 240_000
const LARGO_MAXIMO_ERROR = 500

export type CodigoErrorCampana =
  | 'no_encontrada'
  | 'estado_invalido'
  | 'sin_clave'
  | 'sin_contenido'
  | 'sin_destinatarios'

/** Error esperado antes de empezar a enviar; la ruta lo traduce a un código HTTP. */
export class ErrorCampana extends Error {
  readonly codigo: CodigoErrorCampana

  constructor(codigo: CodigoErrorCampana, mensaje: string) {
    super(mensaje)
    this.name = 'ErrorCampana'
    this.codigo = codigo
  }
}

export interface ResultadoCampana {
  id: string | number
  estado: 'enviada' | 'error'
  totalDestinatarios: number
  totalEnviados: number
  totalFallidos: number
  errorEnvio: string
}

export interface MensajeCampana {
  from: string
  asunto: string
  html: string
  texto: string
}

export interface ContextoTanda {
  /** Número de tanda, desde 1. */
  numero: number
  total: number
  claveIdempotencia: string
}

export type ResultadoTanda =
  /** Resend aceptó el pedido; `errores` trae un motivo por cada correo que rechazó. */
  | { tipo: 'ok'; aceptados: number; errores: string[] }
  /**
   * Resend rechazó la tanda entera. `sistemica` es true cuando el problema afecta a todos los
   * envíos (clave, cuota, remitente): no tiene sentido seguir con las demás tandas.
   */
  | { tipo: 'falla'; motivo: string; sistemica: boolean }

export interface DependenciasEnvio {
  enviarTanda: (
    destinatarios: string[],
    mensaje: MensajeCampana,
    contexto: ContextoTanda,
  ) => Promise<ResultadoTanda>
}

/** Remitente de la newsletter; en pruebas con Resend solo sirve `onboarding@resend.dev`. */
export function remitenteNewsletter(): string {
  return process.env.NEWSLETTER_FROM?.trim() || 'Reflexiones <onboarding@resend.dev>'
}

function urlBaseSitio(): string {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'http://localhost:3000')
  return base.replace(/\/+$/, '')
}

const esperarMs = (ms: number) => new Promise<void>((resolver) => setTimeout(resolver, ms))

/** Errores de Resend que se reintentan: límite de frecuencia o falla temporal del servicio. */
export function convieneReintentar(error: ErrorResponse): boolean {
  if (error.statusCode === 429) return error.name === 'rate_limit_exceeded'
  return typeof error.statusCode === 'number' && error.statusCode >= 500
}

/** Pasa los errores de Resend a mensajes claros en español. */
export function traducirErrorResend(error: ErrorResponse): string {
  const mensaje = error.message.toLowerCase()
  switch (error.name) {
    case 'invalid_api_key':
    case 'missing_api_key':
      return 'La clave de Resend (RESEND_API_KEY) falta o no es válida.'
    case 'restricted_api_key':
      return 'La clave de Resend no tiene permiso para enviar correos.'
    case 'daily_quota_exceeded':
    case 'monthly_quota_exceeded':
      return 'Se alcanzó la cuota de Resend; los correos restantes no se enviaron.'
    case 'rate_limit_exceeded':
      return 'Resend está limitando la frecuencia de envíos; inténtalo de nuevo en un minuto.'
    default:
      break
  }
  if (mensaje.includes('own email address')) {
    return 'Con onboarding@resend.dev solo puedes enviar a tu propio correo. Verificá un dominio en Resend y configúralo en NEWSLETTER_FROM.'
  }
  if (mensaje.includes('not verified') || mensaje.includes('verify')) {
    return 'El dominio del remitente no está verificado en Resend.'
  }
  return `${error.name}: ${error.message}`
}

/** Reúne los motivos distintos de una tanda para el campo de error, sin pasarse de largo. */
export function resumirMotivos(motivos: string[], maximo = 3): string {
  const distintos = [...new Set(motivos.map((m) => m.trim()).filter((m) => m.length > 0))]
  const mostrados = distintos.slice(0, maximo)
  const resto = distintos.length - mostrados.length
  return resto > 0 ? `${mostrados.join('; ')} y ${resto} más` : mostrados.join('; ')
}

type ClienteLotes = Resend['batch']
type LoteConErrores = { errors?: ReadonlyArray<{ message: string }> | undefined }

/** Motivos de los correos que Resend rechazó dentro de una tanda aceptada. */
function motivosDelLote(lote: LoteConErrores): string[] {
  return (lote.errors ?? []).map((fallo) => fallo.message)
}

/** Adaptador real de Resend: tandas por lotes, con ritmo, clave de idempotencia y reintento ante límites. */
export function crearDependenciasResend(
  cliente: ClienteLotes,
  esperar: (ms: number) => Promise<void> = esperarMs,
): DependenciasEnvio {
  let proximoPermitido = 0

  return {
    async enviarTanda(destinatarios, mensaje, contexto) {
      const correos: CreateBatchOptions = destinatarios.map((to) => ({
        from: mensaje.from,
        to,
        subject: mensaje.asunto,
        html: mensaje.html,
        text: mensaje.texto,
      }))

      // JRL: la clave de idempotencia evita duplicar correos si se reintenta un pedido que sí había llegado
      const pedirLote = () =>
        cliente.send(correos, {
          batchValidation: 'permissive',
          idempotencyKey: contexto.claveIdempotencia,
        })

      for (let intento = 1; intento <= INTENTOS_POR_TANDA; intento++) {
        const ritmo = proximoPermitido - Date.now()
        if (ritmo > 0) await esperar(ritmo)
        proximoPermitido = Date.now() + RITMO_TANDA_MS

        let resultado
        try {
          resultado = await pedirLote()
        } catch (error) {
          if (intento === INTENTOS_POR_TANDA) throw error
          await esperar(PAUSA_REINTENTO_MS * intento)
          continue
        }

        if (resultado.error) {
          const reintentable = convieneReintentar(resultado.error)
          if (reintentable && intento < INTENTOS_POR_TANDA) {
            await esperar(PAUSA_REINTENTO_MS * intento)
            continue
          }
          return { tipo: 'falla', motivo: traducirErrorResend(resultado.error), sistemica: !reintentable }
        }

        const lote = resultado.data
        return { tipo: 'ok', aceptados: lote.data.length, errores: motivosDelLote(lote) }
      }

      throw new Error('Resend no respondió a la tanda')
    },
  }
}

async function buscarCampana(payload: Payload, id: string | number) {
  try {
    return await payload.findByID({
      collection: 'campaigns',
      id,
      depth: 0,
      overrideAccess: true,
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'NotFound') return null
    throw error
  }
}

async function actualizarCampana(
  payload: Payload,
  id: string | number,
  datos: {
    estado?: 'enviando' | 'enviada' | 'error'
    enviadaAt?: string
    totalDestinatarios?: number
    totalEnviados?: number
    totalFallidos?: number
    errorEnvio?: string
  },
): Promise<void> {
  await payload.update({
    collection: 'campaigns',
    id,
    data: datos,
    depth: 0,
    overrideAccess: true,
  })
}

/** Destinatarios únicos y en minúsculas, en el orden en que los devuelve la base. */
export function destinatariosDe(correos: string[]): string[] {
  const vistos = new Set<string>()
  const resultado: string[] = []
  for (const crudo of correos) {
    const correo = crudo.trim().toLowerCase()
    if (correo.length === 0 || vistos.has(correo)) continue
    vistos.add(correo)
    resultado.push(correo)
  }
  return resultado
}

/**
 * Envía una campaña a todos los suscriptores activos, en tandas de 100 correos.
 * Antes de tocar el estado verifica campaña, clave de Resend, contenido y destinatarios, así un
 * problema de configuración no deja la campaña trabada en «enviando». Devuelve el estado final
 * y los contadores reales; los errores previos al envío se lanzan como `ErrorCampana`.
 */
export async function enviarCampana(
  payload: Payload,
  id: string | number,
  deps?: DependenciasEnvio,
): Promise<ResultadoCampana> {
  const campana = await buscarCampana(payload, id)
  if (!campana) throw new ErrorCampana('no_encontrada', 'La campaña no existe.')

  if (!sePuedeEnviar(campana.estado)) {
    throw new ErrorCampana(
      'estado_invalido',
      campana.estado === 'enviando'
        ? 'La campaña ya se está enviando.'
        : 'La campaña ya fue enviada. Para reenviarla, creá una campaña nueva con el mismo contenido.',
    )
  }

  const clave = process.env.RESEND_API_KEY
  if (!clave) {
    throw new ErrorCampana(
      'sin_clave',
      'Falta RESEND_API_KEY en el servidor: configúrala para poder enviar campañas.',
    )
  }

  const asunto = campana.asunto.trim()
  const contenido = campana.contenido.trim()
  if (!asunto || !contenido) {
    throw new ErrorCampana('sin_contenido', 'La campaña necesita asunto y contenido antes de enviarse.')
  }

  const suscriptores = await payload.find({
    collection: 'subscribers',
    where: { active: { equals: true } },
    pagination: false,
    depth: 0,
    select: { email: true },
    overrideAccess: true,
  })
  const destinatarios = destinatariosDe(suscriptores.docs.map((s) => s.email))
  if (destinatarios.length === 0) {
    throw new ErrorCampana('sin_destinatarios', 'No hay suscriptores activos: no hay a quién enviar la campaña.')
  }

  const envio = deps ?? crearDependenciasResend(new Resend(clave).batch)
  const sitio = await obtenerSitio(payload)
  const mensaje: MensajeCampana = {
    from: remitenteNewsletter(),
    asunto,
    html: plantillaCampana({
      titulo: asunto,
      contenidoHtml: renderizarMarkdown(contenido),
      nombreSitio: sitio.titulo,
      urlSitio: urlBaseSitio(),
    }),
    texto: textoPlano(contenido),
  }

  const total = destinatarios.length
  await actualizarCampana(payload, id, {
    estado: 'enviando',
    totalDestinatarios: total,
    totalEnviados: 0,
    totalFallidos: 0,
    errorEnvio: '',
  })

  const inicio = Date.now()
  const vencimiento = inicio + LIMITE_TIEMPO_MS
  const totalTandas = Math.ceil(total / TAMANO_TANDA)
  let enviados = 0
  const motivos: string[] = []
  let detencion: string | null = null

  try {
    for (let i = 0; i < total; i += TAMANO_TANDA) {
      const numero = i / TAMANO_TANDA + 1
      if (Date.now() > vencimiento) {
        detencion = `Se detuvo por tiempo (más de ${Math.round(LIMITE_TIEMPO_MS / 60_000)} minutos enviando).`
        break
      }
      const tanda = destinatarios.slice(i, i + TAMANO_TANDA)
      const resultado = await envio.enviarTanda(tanda, mensaje, {
        numero,
        total: totalTandas,
        claveIdempotencia: `campana-${id}-${i}-${inicio}`,
      })
      if (resultado.tipo === 'falla') {
        motivos.push(`${resultado.motivo} (tanda ${numero} de ${totalTandas})`)
        if (resultado.sistemica) {
          detencion = `${resultado.motivo} (tanda ${numero} de ${totalTandas}).`
          break
        }
      } else {
        enviados += resultado.aceptados
        motivos.push(...resultado.errores)
      }
      // JRL: contadores reales por tanda; si el proceso se corta, lo guardado refleja lo enviado hasta acá
      await actualizarCampana(payload, id, {
        totalEnviados: enviados,
        totalFallidos: total - enviados,
      })
    }
  } catch (error) {
    detencion =
      error instanceof Error ? `Error inesperado al enviar: ${error.message}` : 'Error inesperado al enviar.'
  }

  // JRL: «fallidos» cuenta a todos los que no recibieron el correo, también los de tandas que no llegaron a intentarse
  const fallidos = total - enviados
  const estado = fallidos === 0 ? 'enviada' : 'error'
  const errorEnvio =
    estado === 'error'
      ? recortar(
          detencion
            ? `${detencion} Quedaron ${fallidos} de ${total} correos sin enviar.`
            : `Resend rechazó ${fallidos} de ${total} correos: ${resumirMotivos(motivos)}.`,
          LARGO_MAXIMO_ERROR,
        )
      : ''

  await actualizarCampana(payload, id, {
    estado,
    enviadaAt: new Date().toISOString(),
    totalEnviados: enviados,
    totalFallidos: fallidos,
    errorEnvio,
  })

  payload.logger.info(
    `[campañas] ${id}: ${estado} (${enviados} enviados, ${fallidos} fallidos de ${total})`,
  )

  return { id, estado, totalDestinatarios: total, totalEnviados: enviados, totalFallidos: fallidos, errorEnvio }
}

function recortar(texto: string, maximo: number): string {
  return texto.length > maximo ? `${texto.slice(0, maximo - 1)}…` : texto
}

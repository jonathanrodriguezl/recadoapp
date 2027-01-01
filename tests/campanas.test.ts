import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Payload } from 'payload'
import {
  TAMANO_TANDA,
  crearDependenciasResend,
  destinatariosDe,
  enviarCampana,
  ErrorCampana,
  resumirMotivos,
  traducirErrorResend,
  convieneReintentar,
  type DependenciasEnvio,
  type ResultadoTanda,
} from '../src/controladores/campanas.ts'
import { plantillaCampana } from '../src/modelos/correo.ts'
import { sePuedeEnviar } from '../src/modelos/estadoCampana.ts'

interface CampanaPrueba {
  id: number
  asunto: string
  contenido: string
  estado: 'borrador' | 'enviando' | 'enviada' | 'error'
  totalDestinatarios?: number | null
  totalEnviados?: number | null
  totalFallidos?: number | null
  errorEnvio?: string | null
  enviadaAt?: string | null
}

type Actualizacion = {
  id: number
  estado?: string
  totalDestinatarios?: number
  totalEnviados?: number
  totalFallidos?: number
  errorEnvio?: string
  enviadaAt?: string
}

/** Payload mínimo en memoria: solo lo que usa enviarCampana. Registra cada actualización. */
function payloadFalso(campanas: CampanaPrueba[], suscriptores: string[]) {
  const actualizaciones: Actualizacion[] = []
  const registro: string[] = []

  const payload = {
    findByID: async ({ id }: { id: number }) => {
      const campana = campanas.find((c) => c.id === id)
      if (!campana) {
        const error = new Error('Not found')
        error.name = 'NotFound'
        throw error
      }
      return { ...campana }
    },
    find: async ({ collection }: { collection: string }) => {
      if (collection === 'subscribers') {
        return {
          docs: suscriptores.map((email) => ({ email })),
          totalDocs: suscriptores.length,
        }
      }
      return { docs: [], totalDocs: 0 }
    },
    update: async ({ id, data }: { id: number; data: Omit<Actualizacion, 'id'> }) => {
      actualizaciones.push({ id, ...data })
      const campana = campanas.find((c) => c.id === id)
      if (campana) Object.assign(campana, data)
      return { ...campana, ...data }
    },
    findGlobal: async () => ({ titulo: 'Reflexiones de prueba' }),
    logger: {
      info: (mensaje: string) => registro.push(mensaje),
      error: (mensaje: string) => registro.push(mensaje),
    },
  }

  return { payload: payload as unknown as Payload, actualizaciones, registro }
}

function conClave<T>(valor: string | undefined, cuerpo: () => Promise<T>): Promise<T> {
  const anterior = process.env.RESEND_API_KEY
  if (valor === undefined) delete process.env.RESEND_API_KEY
  else process.env.RESEND_API_KEY = valor
  return cuerpo().finally(() => {
    if (anterior === undefined) delete process.env.RESEND_API_KEY
    else process.env.RESEND_API_KEY = anterior
  })
}

function correos(n: number): string[] {
  return Array.from({ length: n }, (_, i) => `persona${i + 1}@ejemplo.com`)
}

/** Envío simulado que cuenta tandas y devuelve lo que se le indique por número de tanda. */
function envioSimulado(
  porTanda: (destinatarios: string[], numero: number) => ResultadoTanda | Promise<ResultadoTanda>,
) {
  const tandas: { destinatarios: string[]; numero: number; asunto: string; remitente: string }[] = []
  const deps: DependenciasEnvio = {
    enviarTanda: async (destinatarios, mensaje, contexto) => {
      tandas.push({
        destinatarios,
        numero: contexto.numero,
        asunto: mensaje.asunto,
        remitente: mensaje.from,
      })
      return porTanda(destinatarios, contexto.numero)
    },
  }
  return { deps, tandas }
}

test('plantillaCampana arma el correo sin botón y con el pie de suscripción', () => {
  const html = plantillaCampana({
    titulo: 'Hola <b>mundos</b>',
    contenidoHtml: '<p>Contenido &amp; texto</p>',
    nombreSitio: 'Reflexiones <3',
    urlSitio: 'https://recadoapp.vercel.app',
  })
  assert.match(html, /<title>Hola &lt;b&gt;mundos&lt;\/b&gt;<\/title>/)
  assert.match(html, /<h1[^>]*>Hola &lt;b&gt;mundos&lt;\/b&gt;<\/h1>/)
  assert.ok(html.includes('<p>Contenido &amp; texto</p>'))
  assert.ok(html.includes('Recibes este correo porque te suscribiste a Reflexiones &lt;3.'))
  assert.ok(html.includes('<a href="https://recadoapp.vercel.app"'))
  assert.ok(!html.includes('Leer en la web'))
})

test('plantillaCampana no dibuja un enlace vacío si no hay URL del sitio', () => {
  const html = plantillaCampana({ titulo: 'Sin sitio', contenidoHtml: '<p>x</p>' })
  assert.ok(html.includes('Recibes este correo porque te suscribiste.'))
  assert.ok(!html.includes('href=""'))
})

test('estadoCampana: solo borrador y con errores se pueden enviar', () => {
  assert.equal(sePuedeEnviar('borrador'), true)
  assert.equal(sePuedeEnviar('error'), true)
  assert.equal(sePuedeEnviar('enviando'), false)
  assert.equal(sePuedeEnviar('enviada'), false)
})

test('campanas: ayudantes puros de destinatarios, motivos y errores de Resend', () => {
  assert.deepEqual(destinatariosDe([' A@x.com ', 'b@x.com', 'a@x.com', '', 'B@X.com']), [
    'a@x.com',
    'b@x.com',
  ])
  assert.equal(resumirMotivos(['a', 'b', 'a', ' c ']), 'a; b; c')
  assert.equal(resumirMotivos(['a', 'b', 'c', 'd', 'e']), 'a; b; c y 2 más')
  assert.equal(
    traducirErrorResend({ name: 'daily_quota_exceeded', message: 'You exceeded your daily quota', statusCode: 429 }),
    'Se alcanzó la cuota de Resend; los correos restantes no se enviaron.',
  )
  assert.match(
    traducirErrorResend({ name: 'validation_error', message: 'You can only send testing emails to your own email address', statusCode: 403 }),
    /onboarding@resend\.dev/,
  )
  assert.equal(
    traducirErrorResend({ name: 'application_error', message: 'boom', statusCode: 500 }),
    'application_error: boom',
  )
  assert.equal(convieneReintentar({ name: 'rate_limit_exceeded', message: '', statusCode: 429 }), true)
  assert.equal(convieneReintentar({ name: 'daily_quota_exceeded', message: '', statusCode: 429 }), false)
  assert.equal(convieneReintentar({ name: 'application_error', message: '', statusCode: 503 }), true)
  assert.equal(convieneReintentar({ name: 'invalid_api_key', message: '', statusCode: 401 }), false)
})

test('enviarCampana: errores previos al envío no dejan la campaña trabada', async () => {
  const { payload, actualizaciones } = payloadFalso(
    [
      { id: 1, asunto: 'Prueba', contenido: 'Hola', estado: 'borrador' },
      { id: 2, asunto: 'Ya fue', contenido: 'Hola', estado: 'enviada' },
      { id: 3, asunto: 'En curso', contenido: 'Hola', estado: 'enviando' },
      { id: 4, asunto: '', contenido: 'Hola', estado: 'borrador' },
    ],
    ['alguien@ejemplo.com'],
  )
  const { deps, tandas } = envioSimulado(() => ({ tipo: 'ok', aceptados: 1, errores: [] }))

  await assert.rejects(enviarCampana(payload, 99, deps), (error: unknown) => {
    assert.ok(error instanceof ErrorCampana)
    assert.equal(error.codigo, 'no_encontrada')
    return true
  })

  for (const [id, codigo] of [
    [2, 'estado_invalido'],
    [3, 'estado_invalido'],
  ] as const) {
    await assert.rejects(enviarCampana(payload, id, deps), (error: unknown) => {
      assert.ok(error instanceof ErrorCampana)
      assert.equal(error.codigo, codigo)
      return true
    })
  }

  await conClave(undefined, () =>
    assert.rejects(enviarCampana(payload, 1, deps), (error: unknown) => {
      assert.ok(error instanceof ErrorCampana)
      assert.equal(error.codigo, 'sin_clave')
      return true
    }),
  )

  await conClave('re_prueba', async () => {
    await assert.rejects(enviarCampana(payload, 4, deps), (error: unknown) => {
      assert.ok(error instanceof ErrorCampana)
      assert.equal(error.codigo, 'sin_contenido')
      return true
    })
  })

  const vacia = payloadFalso([{ id: 9, asunto: 'Sin gente', contenido: 'Hola', estado: 'borrador' }], [])
  await conClave('re_prueba', () =>
    assert.rejects(enviarCampana(vacia.payload, 9, deps), (error: unknown) => {
      assert.ok(error instanceof ErrorCampana)
      assert.equal(error.codigo, 'sin_destinatarios')
      return true
    }),
  )

  assert.equal(tandas.length, 0, 'nunca se llama al envío si falla la verificación')
  assert.equal(actualizaciones.length, 0, 'ninguna campaña queda en «enviando»')
  assert.equal(vacia.actualizaciones.length, 0)
})

test('enviarCampana: envía en tandas de 100 y deja contadores y estado finales', async () => {
  const gente = correos(TAMANO_TANDA * 2 + 50)
  const { payload, actualizaciones } = payloadFalso(
    [{ id: 7, asunto: '  Número 12  ', contenido: '# Hola\n\n**Texto**', estado: 'borrador' }],
    gente,
  )
  const { deps, tandas } = envioSimulado((destinatarios) => ({
    tipo: 'ok',
    aceptados: destinatarios.length,
    errores: [],
  }))

  const resultado = await conClave('re_prueba', () => enviarCampana(payload, 7, deps))

  assert.deepEqual(
    tandas.map((t) => [t.numero, t.destinatarios.length]),
    [
      [1, 100],
      [2, 100],
      [3, 50],
    ],
  )
  assert.equal(tandas[0].asunto, 'Número 12')
  assert.match(tandas[0].remitente, /onboarding@resend\.dev|</)

  assert.equal(resultado.estado, 'enviada')
  assert.equal(resultado.totalDestinatarios, 250)
  assert.equal(resultado.totalEnviados, 250)
  assert.equal(resultado.totalFallidos, 0)
  assert.equal(resultado.errorEnvio, '')

  // JRL: primero pasa a «enviando» con el total, luego actualiza por tanda y al final cierra el estado
  assert.equal(actualizaciones[0].estado, 'enviando')
  assert.equal(actualizaciones[0].totalDestinatarios, 250)
  assert.equal(actualizaciones[0].totalEnviados, 0)
  assert.deepEqual(
    actualizaciones.slice(1, 4).map((a) => a.totalEnviados),
    [100, 200, 250],
  )
  const final = actualizaciones.at(-1)
  assert.equal(final?.estado, 'enviada')
  assert.ok(final?.enviadaAt)
  assert.equal(final?.totalEnviados, 250)
  assert.equal(final?.totalFallidos, 0)
  assert.equal(final?.errorEnvio, '')
})

test('enviarCampana: con rechazos parciales termina en «error» con los contadores reales', async () => {
  const gente = correos(TAMANO_TANDA + 20)
  const { payload } = payloadFalso(
    [{ id: 8, asunto: 'Parcial', contenido: 'Hola', estado: 'borrador' }],
    gente,
  )
  const { deps, tandas } = envioSimulado((destinatarios) => ({
    tipo: 'ok',
    aceptados: destinatarios.length - 1,
    errores: ['invalid recipient'],
  }))

  const resultado = await conClave('re_prueba', () => enviarCampana(payload, 8, deps))

  assert.equal(tandas.length, 2)
  assert.equal(resultado.estado, 'error')
  assert.equal(resultado.totalEnviados, TAMANO_TANDA + 18)
  assert.equal(resultado.totalFallidos, 2)
  assert.match(
    resultado.errorEnvio,
    new RegExp(`^Resend rechazó 2 de ${TAMANO_TANDA + 20} correos: invalid recipient\\.$`),
  )
})

test('enviarCampana: una falla sistémica detiene el envío; una transitoria no', async () => {
  const gente = correos(TAMANO_TANDA * 3)
  const sistematica = payloadFalso(
    [{ id: 1, asunto: 'A', contenido: 'Hola', estado: 'borrador' }],
    gente,
  )
  const sist = envioSimulado((_d, numero) =>
    numero === 1
      ? { tipo: 'ok', aceptados: TAMANO_TANDA, errores: [] }
      : { tipo: 'falla', motivo: 'Se alcanzó la cuota', sistemica: true },
  )
  const r1 = await conClave('re_prueba', () => enviarCampana(sistematica.payload, 1, sist.deps))
  assert.equal(sist.tandas.length, 2, 'no sigue con las tandas después de una falla sistémica')
  assert.equal(r1.estado, 'error')
  assert.equal(r1.totalEnviados, TAMANO_TANDA)
  assert.equal(r1.totalFallidos, TAMANO_TANDA * 2)
  assert.match(
    r1.errorEnvio,
    /^Se alcanzó la cuota \(tanda 2 de 3\)\. Quedaron 200 de 300 correos sin enviar\.$/,
  )

  const transitoria = payloadFalso(
    [{ id: 2, asunto: 'B', contenido: 'Hola', estado: 'borrador' }],
    gente,
  )
  const trans = envioSimulado((_d, numero) =>
    numero === 2
      ? { tipo: 'falla', motivo: 'Resend está limitando', sistemica: false }
      : { tipo: 'ok', aceptados: TAMANO_TANDA, errores: [] },
  )
  const r2 = await conClave('re_prueba', () => enviarCampana(transitoria.payload, 2, trans.deps))
  assert.equal(trans.tandas.length, 3, 'una falla transitoria no detiene las demás tandas')
  assert.equal(r2.estado, 'error')
  assert.equal(r2.totalEnviados, TAMANO_TANDA * 2)
  assert.equal(r2.totalFallidos, TAMANO_TANDA)
  assert.match(r2.errorEnvio, /tanda 2 de 3/)

  const rota = payloadFalso([{ id: 3, asunto: 'C', contenido: 'Hola', estado: 'borrador' }], gente)
  const fallo = envioSimulado(() => {
    throw new Error('sin red')
  })
  const r3 = await conClave('re_prueba', () => enviarCampana(rota.payload, 3, fallo.deps))
  assert.equal(r3.estado, 'error')
  assert.equal(r3.totalEnviados, 0)
  assert.equal(r3.totalFallidos, TAMANO_TANDA * 3)
  assert.match(r3.errorEnvio, /^Error inesperado al enviar: sin red Quedaron 300 de 300 correos sin enviar\.$/)
})

test('crearDependenciasResend: lotes permissivos con idempotencia y reintentos ante límites', async () => {
  const esperas: number[] = []
  const mensaje = { from: 'Reflexiones <onboarding@resend.dev>', asunto: 'Asunto', html: '<p>x</p>', texto: 'x' }
  const personas = correos(3)

  const llamadas: unknown[] = []
  const clienteOk = {
    send: async (lote: unknown, opciones: unknown) => {
      llamadas.push({ lote, opciones })
      return {
        data: { data: [{ id: 'a' }, { id: 'b' }], errors: [{ index: 2, message: 'invalid to' }] },
        error: null,
        headers: null,
      }
    },
  }
  const ok = crearDependenciasResend(
    clienteOk as unknown as Parameters<typeof crearDependenciasResend>[0],
    async (ms) => {
      esperas.push(ms)
    },
  )
  const rOk = await ok.enviarTanda(personas, mensaje, { numero: 1, total: 1, claveIdempotencia: 'k1' })
  assert.equal(rOk.tipo, 'ok')
  if (rOk.tipo === 'ok') {
    assert.equal(rOk.aceptados, 2)
    assert.deepEqual(rOk.errores, ['invalid to'])
  }
  const primera = llamadas[0] as { lote: Array<Record<string, unknown>>; opciones: Record<string, unknown> }
  assert.equal(primera.lote.length, 3)
  assert.deepEqual(primera.lote[1], {
    from: mensaje.from,
    to: 'persona2@ejemplo.com',
    subject: 'Asunto',
    html: '<p>x</p>',
    text: 'x',
  })
  assert.equal(primera.opciones.batchValidation, 'permissive')
  assert.equal(primera.opciones.idempotencyKey, 'k1')

  let intentos = 0
  const clienteLimite = {
    send: async () => {
      intentos++
      return {
        data: null,
        error: { name: 'rate_limit_exceeded', message: 'slow down', statusCode: 429 },
        headers: null,
      }
    },
  }
  const limite = crearDependenciasResend(
    clienteLimite as unknown as Parameters<typeof crearDependenciasResend>[0],
    async () => {},
  )
  const rLimite = await limite.enviarTanda(personas, mensaje, { numero: 1, total: 1, claveIdempotencia: 'k2' })
  assert.equal(intentos, 3, 'reintenta el límite de frecuencia hasta 3 veces')
  assert.deepEqual(rLimite, { tipo: 'falla', motivo: 'Resend está limitando la frecuencia de envíos; inténtalo de nuevo en un minuto.', sistemica: false })

  intentos = 0
  const clienteCuota = {
    send: async () => {
      intentos++
      return {
        data: null,
        error: { name: 'daily_quota_exceeded', message: 'quota', statusCode: 429 },
        headers: null,
      }
    },
  }
  const cuota = crearDependenciasResend(
    clienteCuota as unknown as Parameters<typeof crearDependenciasResend>[0],
    async () => {},
  )
  const rCuota = await cuota.enviarTanda(personas, mensaje, { numero: 1, total: 1, claveIdempotencia: 'k3' })
  assert.equal(intentos, 1, 'la cuota agotada no se reintenta')
  assert.deepEqual(rCuota, {
    tipo: 'falla',
    motivo: 'Se alcanzó la cuota de Resend; los correos restantes no se enviaron.',
    sistemica: true,
  })

  esperas.length = 0
  intentos = 0
  const clienteRed = {
    send: async () => {
      intentos++
      if (intentos < 3) throw new Error('ECONNRESET')
      return { data: { data: [{ id: 'z' }, { id: 'y' }, { id: 'x' }], errors: [] }, error: null, headers: null }
    },
  }
  const red = crearDependenciasResend(
    clienteRed as unknown as Parameters<typeof crearDependenciasResend>[0],
    async (ms) => {
      esperas.push(ms)
    },
  )
  const rRed = await red.enviarTanda(personas, mensaje, { numero: 1, total: 1, claveIdempotencia: 'k4' })
  assert.equal(intentos, 3, 'un error de red se reintenta')
  assert.deepEqual(rRed, { tipo: 'ok', aceptados: 3, errores: [] })
  // JRL: las pausas de reintento pasan por el reloj inyectado (1,5 s y 3 s), así los tests no demoran;
  // las demás esperas son las de ritmo entre pedidos (menos de 200 ms)
  assert.deepEqual(
    esperas.filter((ms) => ms >= 1000),
    [1500, 3000],
  )
  assert.ok(esperas.every((ms) => ms <= 200 || ms >= 1000))
})

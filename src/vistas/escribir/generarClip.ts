import {
  FAMILIA_TARJETA,
  PALETAS_TARJETA,
  envolverTexto,
  type FondoTarjeta,
} from '@/modelos/imagenRedes'

export interface DatosClip {
  titulo: string
  resumen: string
  autor: string
  sitioTitulo: string
  hostname: string
  fondo: FondoTarjeta
  audioUrl?: string
  duracionSegundos?: number
}

export interface ResultadoClip {
  blob: Blob
  extension: 'mp4' | 'webm'
}

/**
 * JRL: arma un clip vertical (1080×1920) en el navegador con Canvas + MediaRecorder.
 * Tres escenas (título, idea, cierre con dominio) y, si hay audioUrl, le suma la voz.
 */
export async function generarClipVertical(datos: DatosClip): Promise<ResultadoClip> {
  if (typeof MediaRecorder === 'undefined' || typeof HTMLCanvasElement === 'undefined') {
    throw new Error('Este navegador no permite grabar video. Probá desde Chrome.')
  }

  const ancho = 1080
  const alto = 1920
  const duracion = datos.duracionSegundos ?? 20
  const canvas = document.createElement('canvas')
  canvas.width = ancho
  canvas.height = alto
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('El navegador no permitió dibujar el video.')
  const contexto: CanvasRenderingContext2D = ctx

  try {
    await document.fonts.ready
  } catch {
    // JRL: fuente de respaldo si el navegador no expone fonts.ready
  }

  const familiaCss = getComputedStyle(document.documentElement)
    .getPropertyValue('--font-inter')
    .trim()
  const familia = familiaCss ? `${familiaCss}, ${FAMILIA_TARJETA}` : FAMILIA_TARJETA
  const paleta = PALETAS_TARJETA[datos.fondo]
  const margen = 96
  const anchoUtil = ancho - margen * 2
  const medir = (texto: string, fuente: string) => {
    ctx.font = fuente
    return ctx.measureText(texto).width
  }

  const fuenteLabel = `600 30px ${familia}`
  const fuenteTitulo = `700 96px ${familia}`
  const fuenteResumen = `400 48px ${familia}`
  const fuenteAutor = `600 54px ${familia}`
  const fuenteDominio = `700 64px ${familia}`
  const lineasTitulo = envolverTexto(datos.titulo.trim() || 'Reflexión', anchoUtil, (t) =>
    medir(t, fuenteTitulo),
  )
  const lineasResumen = envolverTexto(datos.resumen.trim() || datos.titulo, anchoUtil, (t) =>
    medir(t, fuenteResumen),
  )
  const lineasDominio = envolverTexto(datos.hostname, anchoUtil, (t) =>
    medir(t, fuenteDominio),
  )

  // Audio opcional: si el navegador puede decodificarlo, se suma como pista del clip
  let audioCtx: AudioContext | null = null
  let fuenteAudio: AudioBufferSourceNode | null = null
  const pistasAudio: MediaStreamTrack[] = []
  if (datos.audioUrl) {
    try {
      audioCtx = new AudioContext()
      const respuesta = await fetch(datos.audioUrl)
      const datosAudio = await respuesta.arrayBuffer()
      const buffer = await audioCtx.decodeAudioData(datosAudio)
      const destino = audioCtx.createMediaStreamDestination()
      fuenteAudio = audioCtx.createBufferSource()
      fuenteAudio.buffer = buffer
      fuenteAudio.connect(destino)
      pistasAudio.push(...destino.stream.getAudioTracks())
    } catch {
      audioCtx = null
      fuenteAudio = null
      pistasAudio.length = 0
    }
  }

  const stream = canvas.captureStream(30)
  for (const pista of pistasAudio) stream.addTrack(pista)

  const candidatos = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ]
  const tipo = candidatos.find((m) => MediaRecorder.isTypeSupported(m)) ?? ''
  const grabador = new MediaRecorder(stream, {
    ...(tipo ? { mimeType: tipo } : {}),
    videoBitsPerSecond: 4_000_000,
  })
  const partes: Blob[] = []
  grabador.ondataavailable = (evento) => {
    if (evento.data.size > 0) partes.push(evento.data)
  }
  const terminado = new Promise<Blob>((resolver, rechazar) => {
    grabador.onerror = () => rechazar(new Error('No se pudo grabar el clip.'))
    grabador.onstop = () => resolver(new Blob(partes, { type: tipo || 'video/webm' }))
  })

  function dibujar(tiempo: number) {
    contexto.fillStyle = paleta.fondo
    contexto.fillRect(0, 0, ancho, alto)

    // Barra de progreso inferior en acento
    const progreso = Math.min(1, Math.max(0, tiempo / duracion))
    contexto.fillStyle = paleta.linea
    contexto.fillRect(margen, alto - 112, anchoUtil, 6)
    contexto.fillStyle = '#facc15'
    contexto.fillRect(margen, alto - 112, anchoUtil * progreso, 6)

    const tramo = duracion / 3
    const escena = Math.min(2, Math.floor(tiempo / tramo))
    const local = tiempo - escena * tramo
    const alpha = Math.max(0, Math.min(1, Math.min(local / 0.35, (tramo - local) / 0.35)))

    contexto.save()
    contexto.globalAlpha = alpha
    contexto.textAlign = 'left'
    contexto.textBaseline = 'top'
    contexto.fillStyle = paleta.tenue
    contexto.font = fuenteLabel

    if (escena === 0) {
      contexto.fillText((datos.sitioTitulo || '').toUpperCase(), margen, 140)
      const lh = 96 * 1.14
      const visibles = lineasTitulo.slice(0, 9)
      const altoBloque = visibles.length * lh
      let y = Math.max(260, (alto - altoBloque) / 2 - 80)
      contexto.fillStyle = paleta.texto
      contexto.font = fuenteTitulo
      for (const linea of visibles) {
        contexto.fillText(linea, margen, y)
        y += lh
      }
    } else if (escena === 1) {
      contexto.fillText('LA IDEA', margen, 140)
      const lh = 48 * 1.45
      const maximo = Math.max(1, Math.floor((alto - 300 - 240) / lh))
      let y = 300
      contexto.fillStyle = paleta.texto
      contexto.font = fuenteResumen
      for (const linea of lineasResumen.slice(0, maximo)) {
        contexto.fillText(linea, margen, y)
        y += lh
      }
    } else {
      contexto.fillText('LEÉ LA REFLEXIÓN COMPLETA', margen, 140)
      contexto.fillStyle = paleta.texto
      contexto.font = fuenteAutor
      contexto.fillText(datos.autor.trim() || 'Reflexiones', margen, 760)
      contexto.font = fuenteDominio
      let y = 960
      for (const linea of lineasDominio.slice(0, 4)) {
        contexto.fillText(linea, margen, y)
        y += 80
      }
      contexto.fillStyle = paleta.resumen
      contexto.font = fuenteResumen
      contexto.fillText('Entrá al enlace y leé la reflexión →', margen, 1260)
    }
    contexto.restore()
  }

  grabador.start(200)
  const inicio = performance.now()
  if (audioCtx) {
    try {
      await audioCtx.resume()
    } catch {
      // JRL: si el navegador no deja reanudar el audio, se graba sin sonido
    }
  }
  try {
    fuenteAudio?.start(0)
  } catch {
    // JRL: audio ya iniciado o no disponible
  }

  await new Promise<void>((resolver) => {
    function bucle() {
      const tiempo = (performance.now() - inicio) / 1000
      if (tiempo >= duracion) {
        resolver()
        return
      }
      dibujar(tiempo)
      requestAnimationFrame(bucle)
    }
    requestAnimationFrame(bucle)
  })

  grabador.stop()
  try {
    fuenteAudio?.stop()
  } catch {
    // JRL: el audio ya terminó
  }
  const blob = await terminado
  if (audioCtx) void audioCtx.close().catch(() => {})
  for (const pista of pistasAudio) pista.stop()

  return { blob, extension: blob.type.includes('mp4') ? 'mp4' : 'webm' }
}

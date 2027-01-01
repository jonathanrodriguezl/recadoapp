import { FAMILIA_TARJETA, calcularDisposicion, type FormatoImagen } from './imagenRedes'

export interface DatosDibujo {
  formato: FormatoImagen
  titulo: string
  resumen: string
  autor: string
  autorFoto?: string
  sitioTitulo: string
  hostname: string
}

function cargarFoto(foto?: string): Promise<HTMLImageElement | null> {
  if (!foto) return Promise.resolve(null)
  return new Promise((resolver) => {
    const imagen = new Image()
    // JRL: solo pedimos CORS para https; las data URL guardadas en la base no lo necesitan
    if (/^https?:\/\//i.test(foto)) imagen.crossOrigin = 'anonymous'
    imagen.onload = () => resolver(imagen)
    imagen.onerror = () => resolver(null)
    imagen.src = foto
  })
}

/** Dibuja la tarjeta editorial en el canvas indicado (tamaño real del formato elegido). */
export async function dibujarTarjeta(
  canvas: HTMLCanvasElement,
  datos: DatosDibujo,
  signal?: AbortSignal,
): Promise<void> {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('El navegador no permitió dibujar el canvas.')

  const { formato } = datos
  canvas.width = formato.ancho
  canvas.height = formato.alto

  try {
    await document.fonts.ready
  } catch {
    // JRL: si el navegador no expone fonts.ready, se dibuja con la fuente de respaldo
  }
  if (signal?.aborted) return

  const familiaCss = getComputedStyle(document.documentElement)
    .getPropertyValue('--font-inter')
    .trim()
  const familia = familiaCss ? `${familiaCss}, ${FAMILIA_TARJETA}` : FAMILIA_TARJETA
  const medir = (texto: string, fuente: string) => {
    ctx.font = fuente
    return ctx.measureText(texto).width
  }

  const d = calcularDisposicion(
    { ancho: formato.ancho, alto: formato.alto, titulo: datos.titulo, resumen: datos.resumen },
    medir,
    familia,
  )
  const foto = await cargarFoto(datos.autorFoto)
  if (signal?.aborted) return

  // Fondo oscuro editorial, igual que las imágenes OG del sitio
  ctx.fillStyle = '#171717'
  ctx.fillRect(0, 0, d.ancho, d.alto)

  // Cabecera: foto (o inicial) + autor + nombre del sitio
  const autor = datos.autor.trim() || 'Reflexiones'
  const centroX = d.margen + d.tamAvatar / 2
  const centroY = d.margen + d.tamAvatar / 2
  const radio = d.tamAvatar / 2

  if (foto) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(centroX, centroY, radio, 0, Math.PI * 2)
    ctx.closePath()
    ctx.clip()
    const escala = Math.max(d.tamAvatar / foto.width, d.tamAvatar / foto.height)
    const anchoDibujo = foto.width * escala
    const altoDibujo = foto.height * escala
    ctx.drawImage(
      foto,
      centroX - anchoDibujo / 2,
      centroY - altoDibujo / 2,
      anchoDibujo,
      altoDibujo,
    )
    ctx.restore()
    ctx.strokeStyle = 'rgba(245,242,236,0.35)'
    ctx.lineWidth = Math.max(1, d.ancho * 0.0015)
    ctx.beginPath()
    ctx.arc(centroX, centroY, radio, 0, Math.PI * 2)
    ctx.stroke()
  } else {
    ctx.fillStyle = '#f5f2ec'
    ctx.beginPath()
    ctx.arc(centroX, centroY, radio, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#171717'
    ctx.font = `700 ${Math.round(d.tamAvatar * 0.42)}px ${familia}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText((autor.charAt(0) || 'R').toUpperCase(), centroX, centroY + 1)
  }

  const sitioArriba = datos.sitioTitulo.trim().toUpperCase()
  ctx.font = d.fuenteSitio
  const anchoSitio = sitioArriba ? ctx.measureText(sitioArriba).width : 0

  ctx.fillStyle = '#b8b3a8'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  if (sitioArriba) ctx.fillText(sitioArriba, d.ancho - d.margen, centroY)

  const inicioAutor = d.margen + d.tamAvatar + Math.round(d.margen * 0.35)
  const anchoAutorMaximo = Math.max(
    80,
    d.ancho -
      d.margen -
      inicioAutor -
      (anchoSitio > 0 ? anchoSitio + Math.round(d.margen * 0.5) : 0),
  )
  ctx.fillStyle = '#f5f2ec'
  ctx.font = d.fuenteAutor
  ctx.textAlign = 'left'
  ctx.fillText(autor, inicioAutor, centroY, anchoAutorMaximo)

  // Título
  const lhTitulo = d.tamTitulo * 1.14
  ctx.fillStyle = '#f5f2ec'
  ctx.font = d.fuenteTitulo
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  d.lineasTitulo.forEach((linea, i) => {
    ctx.fillText(linea, d.margen, d.tituloY + i * lhTitulo)
  })

  // Resumen
  if (d.lineasResumen.length > 0) {
    const lhResumen = d.tamResumen * 1.45
    ctx.fillStyle = '#cfc9bd'
    ctx.font = d.fuenteResumen
    d.lineasResumen.forEach((linea, i) => {
      ctx.fillText(linea, d.margen, d.resumenY + i * lhResumen)
    })
  }

  // Pie: línea + dominio principal
  const yLinea = d.yPie - Math.round(d.margen * 0.4)
  ctx.strokeStyle = 'rgba(245,242,236,0.22)'
  ctx.lineWidth = Math.max(1, d.ancho * 0.0016)
  ctx.beginPath()
  ctx.moveTo(d.margen, yLinea)
  ctx.lineTo(d.ancho - d.margen, yLinea)
  ctx.stroke()

  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#f5f2ec'
  ctx.font = d.fuenteEnlace
  ctx.textAlign = 'left'
  ctx.fillText(datos.hostname, d.margen, d.yPie + d.tamEnlace * 0.55)
  ctx.fillStyle = '#b8b3a8'
  ctx.textAlign = 'right'
  ctx.fillText('→', d.ancho - d.margen, d.yPie + d.tamEnlace * 0.55)
}

'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  FAMILIA_TARJETA,
  FORMATOS_IMAGEN,
  FORMATO_POR_DEFECTO,
  calcularDisposicion,
  nombreArchivoImagen,
  type FormatoImagen,
} from '@/modelos/imagenRedes'
import { IconoCheck } from './Iconos'

interface Props {
  titulo: string
  resumen: string
  autor: string
  autorFoto?: string
  sitioTitulo: string
  urlSitio: string
  slug: string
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

/** Genera en el navegador una tarjeta PNG editorial con título, resumen, autor y enlace al sitio. */
export function GeneradorImagen({
  titulo,
  resumen,
  autor,
  autorFoto,
  sitioTitulo,
  urlSitio,
  slug,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [formato, setFormato] = useState<FormatoImagen>(FORMATO_POR_DEFECTO)
  const [dibujando, setDibujando] = useState(true)
  const [descargada, setDescargada] = useState(false)
  const [error, setError] = useState('')

  const hostname = useMemo(() => {
    try {
      return new URL(urlSitio).hostname
    } catch {
      return urlSitio.replace(/^https?:\/\//i, '').replace(/\/+$/, '')
    }
  }, [urlSitio])

  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current)
    },
    [],
  )

  useEffect(() => {
    let cancelado = false

    async function dibujar() {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      canvas.width = formato.ancho
      canvas.height = formato.alto

      try {
        await document.fonts.ready
      } catch {
        // JRL: si el navegador no expone fonts.ready, se dibuja con la fuente de respaldo
      }
      if (cancelado) return

      const familiaCss = getComputedStyle(document.documentElement)
        .getPropertyValue('--font-inter')
        .trim()
      const familia = familiaCss ? `${familiaCss}, ${FAMILIA_TARJETA}` : FAMILIA_TARJETA
      const medir = (texto: string, fuente: string) => {
        ctx.font = fuente
        return ctx.measureText(texto).width
      }

      const d = calcularDisposicion(
        { ancho: formato.ancho, alto: formato.alto, titulo, resumen },
        medir,
        familia,
      )

      // Fondo oscuro editorial, igual que las imágenes OG del sitio
      ctx.fillStyle = '#171717'
      ctx.fillRect(0, 0, d.ancho, d.alto)

      // Cabecera: foto (o inicial) + autor + nombre del sitio
      const centroX = d.margen + d.tamAvatar / 2
      const centroY = d.margen + d.tamAvatar / 2
      const radio = d.tamAvatar / 2
      const foto = await cargarFoto(autorFoto)
      if (cancelado) return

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
        ctx.fillText((autor.trim().charAt(0) || 'R').toUpperCase(), centroX, centroY + 1)
      }

      const sitioArriba = sitioTitulo.trim().toUpperCase()
      ctx.font = d.fuenteSitio
      const anchoSitio = sitioArriba ? ctx.measureText(sitioArriba).width : 0

      ctx.fillStyle = '#b8b3a8'
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      if (sitioArriba) ctx.fillText(sitioArriba, d.ancho - d.margen, centroY)

      const inicioAutor = d.margen + d.tamAvatar + Math.round(d.margen * 0.35)
      const anchoAutorMaximo = Math.max(
        80,
        d.ancho - d.margen - inicioAutor - (anchoSitio > 0 ? anchoSitio + Math.round(d.margen * 0.5) : 0),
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
      ctx.fillText(hostname, d.margen, d.yPie + d.tamEnlace * 0.55)
      ctx.fillStyle = '#b8b3a8'
      ctx.textAlign = 'right'
      ctx.fillText('→', d.ancho - d.margen, d.yPie + d.tamEnlace * 0.55)

      if (!cancelado) {
        setError('')
        setDibujando(false)
      }
    }

    void dibujar().catch(() => {
      if (!cancelado) {
        setError('No se pudo dibujar la imagen. Probá con otro formato.')
        setDibujando(false)
      }
    })

    return () => {
      cancelado = true
    }
  }, [formato, titulo, resumen, autor, autorFoto, sitioTitulo, hostname])

  function descargar() {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) {
        setError('No se pudo generar el PNG.')
        return
      }
      const url = URL.createObjectURL(blob)
      const enlace = document.createElement('a')
      enlace.href = url
      enlace.download = nombreArchivoImagen(slug, formato.clave)
      document.body.appendChild(enlace)
      enlace.click()
      enlace.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1500)
      setDescargada(true)
      if (temporizador.current) clearTimeout(temporizador.current)
      temporizador.current = setTimeout(() => setDescargada(false), 1800)
    }, 'image/png')
  }

  return (
    <div className="space-y-3">
      <div
        role="group"
        aria-label="Formato de la imagen"
        className="flex flex-wrap gap-1.5"
      >
        {FORMATOS_IMAGEN.map((opcion) => {
          const activa = opcion.clave === formato.clave
          return (
            <button
              key={opcion.clave}
              type="button"
              onClick={() => {
                setFormato(opcion)
                setDibujando(true)
              }}
              aria-pressed={activa}
              title={`${opcion.ancho} × ${opcion.alto} px`}
              className={`boton h-8 px-2.5 text-xs ${activa ? 'boton-primario' : 'boton-outline'}`}
            >
              {opcion.nombre}
            </button>
          )
        })}
      </div>

      <div className="flex h-64 items-center justify-center rounded-xl border border-borde bg-realce/50 p-3">
        <canvas
          ref={canvasRef}
          width={formato.ancho}
          height={formato.alto}
          aria-label={`Vista previa de la imagen para ${formato.red} (${formato.ancho} por ${formato.alto} píxeles)`}
          className={`max-h-full max-w-full rounded-md border border-borde transition-opacity ${
            dibujando ? 'opacity-60' : 'opacity-100'
          }`}
        />
      </div>

      <p className="text-[11px] leading-5 text-tenue">
        {formato.nombre} · {formato.ancho} × {formato.alto} px · PNG listo para descargar y subir a
        la red.
      </p>

      <button
        type="button"
        onClick={descargar}
        disabled={dibujando}
        className="boton boton-primario h-10 w-full px-4 text-sm"
      >
        {descargada && <IconoCheck width={16} height={16} />}
        {descargada ? 'Imagen descargada' : 'Descargar PNG'}
      </button>

      {error && (
        <p role="alert" className="text-xs text-red-500">
          {error}
        </p>
      )}
    </div>
  )
}

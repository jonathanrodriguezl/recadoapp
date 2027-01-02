'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { dibujarTarjeta } from '@/modelos/dibujarTarjeta'
import {
  FONDOS_TARJETA,
  FORMATOS_IMAGEN,
  nombreArchivoImagen,
  type FondoTarjeta,
} from '@/modelos/imagenRedes'
import {
  normalizarKit,
  type KitRedes,
  type ReelKit,
  type SlideKit,
} from '@/modelos/kit'
import { resumirTexto, textoPlano } from '@/modelos/markdown'
import { generarClipVertical } from './generarClip'
import { IconoCheck, IconoCerrar, IconoChispa, IconoCopiar } from './Iconos'

const FORMATO_CARRUSEL = FORMATOS_IMAGEN.find((f) => f.clave === 'instagram-threads') ?? FORMATOS_IMAGEN[1]
const FORMATO_WHATSAPP = FORMATOS_IMAGEN.find((f) => f.clave === 'whatsapp-estado') ?? FORMATOS_IMAGEN[0]

type Seccion = 'reel' | 'carrusel' | 'hilox' | 'whatsapp' | 'audio' | 'clip'

const SECCIONES: { clave: Seccion; nombre: string }[] = [
  { clave: 'reel', nombre: 'Reel' },
  { clave: 'carrusel', nombre: 'Carrusel' },
  { clave: 'hilox', nombre: 'Hilo X' },
  { clave: 'whatsapp', nombre: 'WhatsApp' },
  { clave: 'audio', nombre: 'Audio' },
  { clave: 'clip', nombre: 'Clip' },
]

const CAMPOS_REEL: { campo: keyof ReelKit; etiqueta: string; filas: number }[] = [
  { campo: 'gancho', etiqueta: 'Gancho (0–3 s)', filas: 2 },
  { campo: 'desarrollo', etiqueta: 'Desarrollo', filas: 5 },
  { campo: 'cierre', etiqueta: 'Cierre / llamada a la acción', filas: 2 },
  { campo: 'textoPantalla', etiqueta: 'Texto en pantalla', filas: 3 },
]

const CLASE_ETIQUETA = 'text-[11px] font-medium uppercase tracking-wider text-tenue'
const CLASE_CAMPO =
  'w-full rounded-lg border border-borde bg-fondo px-3 py-2 text-[13px] leading-6 outline-none placeholder:text-tenue/60 focus-visible:border-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto'

async function copiarAlPortapapeles(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(texto)
      return true
    }
  } catch {
    // JRL: probamos el respaldo con textarea
  }
  try {
    const area = document.createElement('textarea')
    area.value = texto
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(area)
    return ok
  } catch {
    return false
  }
}

function guionCompleto(reel: ReelKit): string {
  return [
    'GANCHO',
    reel.gancho,
    '',
    'DESARROLLO',
    reel.desarrollo,
    '',
    'CIERRE',
    reel.cierre,
    '',
    'TEXTO EN PANTALLA',
    reel.textoPantalla,
  ].join('\n')
}

function descargarCanvas(canvas: HTMLCanvasElement, nombre: string): Promise<void> {
  return new Promise((resolver) => {
    canvas.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob)
        const enlace = document.createElement('a')
        enlace.href = url
        enlace.download = nombre
        document.body.appendChild(enlace)
        enlace.click()
        enlace.remove()
        setTimeout(() => URL.revokeObjectURL(url), 1500)
      }
      resolver()
    }, 'image/png')
  })
}

interface Props {
  slug: string
  titulo: string
  contenido: string
  resumen: string
  autor: string
  autorFoto: string
  sitioTitulo: string
  urlSitio: string
  publicada: boolean
  kit: KitRedes | null
  onCambiarKit: (kit: KitRedes | null) => void
  onCerrar: () => void
}

/** Panel «Una idea → todo»: reel, carrusel, hilo de X, WhatsApp, audio y clip a partir de la reflexión. */
export function PanelMultiplicar({
  slug,
  titulo,
  contenido,
  resumen,
  autor,
  autorFoto,
  sitioTitulo,
  urlSitio,
  publicada,
  kit,
  onCambiarKit,
  onCerrar,
}: Props) {
  const [seccion, setSeccion] = useState<Seccion>('reel')
  const [generando, setGenerando] = useState(false)
  const [errorGeneral, setErrorGeneral] = useState('')
  const [copiado, setCopiado] = useState<string | null>(null)
  const [fondo, setFondo] = useState<FondoTarjeta>(kit?.fondo ?? 'negro')
  const [slideActiva, setSlideActiva] = useState(0)
  const [descargando, setDescargando] = useState(false)
  const [generandoAudio, setGenerandoAudio] = useState(false)
  const [errorAudio, setErrorAudio] = useState('')
  const [generandoClip, setGenerandoClip] = useState(false)
  const [errorClip, setErrorClip] = useState('')
  const [clipUrl, setClipUrl] = useState<string | null>(null)
  const [clipExtension, setClipExtension] = useState<'mp4' | 'webm'>('webm')

  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)
  const slideCanvasRef = useRef<HTMLCanvasElement | null>(null)

  const baseSitio = urlSitio.replace(/\/+$/, '')
  const hostname = useMemo(() => {
    try {
      return new URL(urlSitio).hostname
    } catch {
      return baseSitio.replace(/^https?:\/\//i, '')
    }
  }, [urlSitio, baseSitio])

  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current)
    },
    [],
  )

  useEffect(
    () => () => {
      if (clipUrl) URL.revokeObjectURL(clipUrl)
    },
    [clipUrl],
  )

  const indiceSlide = kit ? Math.min(slideActiva, Math.max(0, kit.slides.length - 1)) : 0

  // JRL: vista previa del slide activo del carrusel
  useEffect(() => {
    if (seccion !== 'carrusel' || !kit) return
    const canvas = slideCanvasRef.current
    const slide = kit.slides[indiceSlide]
    if (!canvas || !slide) return
    const control = new AbortController()
    void dibujarTarjeta(
      canvas,
      {
        formato: FORMATO_CARRUSEL,
        fondo,
        titulo: slide.titulo,
        resumen: slide.texto,
        autor,
        autorFoto,
        sitioTitulo,
        hostname,
      },
      control.signal,
    ).catch(() => {
      // JRL: si falla el dibujo de la vista previa, la descarga igual se intenta
    })
    return () => control.abort()
  }, [seccion, kit, indiceSlide, fondo, autor, autorFoto, sitioTitulo, hostname])

  async function copiar(clave: string, texto: string) {
    const ok = await copiarAlPortapapeles(texto)
    if (!ok) {
      setErrorGeneral('No se pudo copiar al portapapeles.')
      return
    }
    setCopiado(clave)
    if (temporizador.current) clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => setCopiado(null), 1600)
  }

  async function generar() {
    if (generando) return
    if (!contenido.trim()) {
      setErrorGeneral('Escribí la reflexión antes de multiplicarla.')
      return
    }
    setGenerando(true)
    setErrorGeneral('')
    try {
      const respuesta = await fetch('/api/ai/kit', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: titulo, content: contenido }),
      })
      const datos = (await respuesta.json().catch(() => null)) as
        | (KitRedes & { error?: string })
        | null
      if (!respuesta.ok || !datos) {
        throw new Error(datos?.error ?? 'No se pudo generar el kit.')
      }
      const normalizado = normalizarKit(datos)
      if (!normalizado) throw new Error('La IA devolvió un kit con formato inválido.')
      onCambiarKit({
        ...normalizado,
        fondo,
        ...(kit?.audioUrl ? { audioUrl: kit.audioUrl } : {}),
        generadoAt: new Date().toISOString(),
      })
      setSlideActiva(0)
    } catch (error) {
      setErrorGeneral(error instanceof Error ? error.message : 'No se pudo generar el kit.')
    } finally {
      setGenerando(false)
    }
  }

  function actualizar(parcial: Partial<KitRedes>) {
    if (!kit) return
    onCambiarKit({ ...kit, ...parcial })
  }

  function actualizarReel(campo: keyof ReelKit, valor: string) {
    if (!kit) return
    actualizar({ reel: { ...kit.reel, [campo]: valor } })
  }

  function actualizarSlide(indice: number, campo: keyof SlideKit, valor: string) {
    if (!kit) return
    actualizar({
      slides: kit.slides.map((slide, i) => (i === indice ? { ...slide, [campo]: valor } : slide)),
    })
  }

  function agregarSlide() {
    if (!kit) return
    actualizar({ slides: [...kit.slides, { titulo: 'Nuevo slide', texto: 'Escribí la idea…' }] })
    setSlideActiva(kit.slides.length)
  }

  function quitarSlide(indice: number) {
    if (!kit || kit.slides.length <= 1) return
    actualizar({ slides: kit.slides.filter((_, i) => i !== indice) })
    setSlideActiva((actual) => Math.max(0, Math.min(actual, kit.slides.length - 2)))
  }

  function actualizarHilo(indice: number, valor: string) {
    if (!kit) return
    actualizar({ hiloX: kit.hiloX.map((tweet, i) => (i === indice ? valor : tweet)) })
  }

  function agregarTweet() {
    if (!kit) return
    actualizar({ hiloX: [...kit.hiloX, ''] })
  }

  function quitarTweet(indice: number) {
    if (!kit || kit.hiloX.length <= 1) return
    actualizar({ hiloX: kit.hiloX.filter((_, i) => i !== indice) })
  }

  function cambiarFondo(nuevo: FondoTarjeta) {
    setFondo(nuevo)
    if (kit) onCambiarKit({ ...kit, fondo: nuevo })
  }

  async function descargarSlide(indice: number) {
    if (!kit) return
    const slide = kit.slides[indice]
    if (!slide) return
    const canvas = document.createElement('canvas')
    await dibujarTarjeta(canvas, {
      formato: FORMATO_CARRUSEL,
      fondo,
      titulo: slide.titulo,
      resumen: slide.texto,
      autor,
      autorFoto,
      sitioTitulo,
      hostname,
    })
    await descargarCanvas(canvas, nombreArchivoImagen(slug || titulo, `slide-${indice + 1}`))
  }

  async function descargarTodas() {
    if (!kit) return
    setDescargando(true)
    for (let i = 0; i < kit.slides.length; i++) {
      await descargarSlide(i)
      await new Promise((resolver) => setTimeout(resolver, 350))
    }
    setDescargando(false)
  }

  async function descargarImagenWhatsapp() {
    if (!kit) return
    const canvas = document.createElement('canvas')
    await dibujarTarjeta(canvas, {
      formato: FORMATO_WHATSAPP,
      fondo,
      titulo,
      resumen: kit.whatsapp,
      autor,
      autorFoto,
      sitioTitulo,
      hostname,
    })
    await descargarCanvas(canvas, nombreArchivoImagen(slug || titulo, 'whatsapp-estado'))
  }

  async function generarAudio() {
    if (generandoAudio) return
    setGenerandoAudio(true)
    setErrorAudio('')
    try {
      const respuesta = await fetch('/api/ai/audio', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texto: textoPlano(contenido), slug: slug || titulo }),
      })
      const datos = (await respuesta.json().catch(() => null)) as
        | { audioUrl?: string; error?: string }
        | null
      if (!respuesta.ok || !datos?.audioUrl) {
        throw new Error(datos?.error ?? 'No se pudo generar el audio.')
      }
      actualizar({ audioUrl: datos.audioUrl })
    } catch (error) {
      setErrorAudio(error instanceof Error ? error.message : 'No se pudo generar el audio.')
    } finally {
      setGenerandoAudio(false)
    }
  }

  async function generarClip() {
    if (generandoClip) return
    setGenerandoClip(true)
    setErrorClip('')
    try {
      const resumenClip =
        resumen.trim() || resumirTexto(contenido, 150) || kit?.whatsapp || titulo
      const { blob, extension } = await generarClipVertical({
        titulo,
        resumen: resumenClip,
        autor,
        sitioTitulo,
        hostname,
        fondo,
        audioUrl: kit?.audioUrl,
        duracionSegundos: 20,
      })
      setClipExtension(extension)
      setClipUrl(URL.createObjectURL(blob))
    } catch (error) {
      setErrorClip(error instanceof Error ? error.message : 'No se pudo generar el clip.')
    } finally {
      setGenerandoClip(false)
    }
  }

  return (
    <aside
      aria-label="Una idea a todo"
      className="absolute inset-0 z-30 flex w-full flex-col border-l border-borde bg-superficie lg:static lg:z-auto lg:w-[560px] lg:shrink-0"
    >
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-borde px-4">
        <div className="flex min-w-0 items-center gap-2">
          <IconoChispa width={16} height={16} />
          <p className="truncate text-sm font-medium">Una idea → todo</p>
        </div>
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar multiplicar"
          className="boton boton-ghost boton-tenue h-8 w-8 shrink-0 p-0"
        >
          <IconoCerrar />
        </button>
      </div>

      {!kit ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-y-auto p-6 text-center">
          <IconoChispa width={28} height={28} />
          <p className="text-sm font-medium">
            Convertí esta reflexión en contenido para todas las redes
          </p>
          <p className="max-w-sm text-xs leading-5 text-tenue">
            Genera un guion de reel, 5 slides para carrusel, un hilo de X, un mensaje para
            WhatsApp, audio con tu voz y un clip corto.
          </p>
          <button
            type="button"
            onClick={() => void generar()}
            disabled={generando}
            className="boton boton-primario h-10 px-4 text-sm"
          >
            {generando ? 'Generando kit…' : 'Generar kit con IA'}
          </button>
          {errorGeneral && (
            <p role="alert" className="text-xs text-red-500">
              {errorGeneral}
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-borde px-4 py-2.5">
            {SECCIONES.map(({ clave, nombre }) => (
              <button
                key={clave}
                type="button"
                onClick={() => setSeccion(clave)}
                aria-pressed={seccion === clave}
                className={`boton h-8 px-2.5 text-xs ${
                  seccion === clave ? 'boton-primario' : 'boton-outline'
                }`}
              >
                {nombre}
              </button>
            ))}
            <button
              type="button"
              onClick={() => void generar()}
              disabled={generando}
              className="boton boton-ghost ml-auto h-8 px-2.5 text-xs"
            >
              {generando ? 'Regenerando…' : 'Regenerar'}
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {seccion === 'reel' && (
              <div className="space-y-3">
                {CAMPOS_REEL.map(({ campo, etiqueta, filas }) => (
                  <label key={campo} className="block">
                    <span className={CLASE_ETIQUETA}>{etiqueta}</span>
                    <textarea
                      rows={filas}
                      value={kit.reel[campo]}
                      onChange={(e) => actualizarReel(campo, e.target.value)}
                      className={`${CLASE_CAMPO} mt-1 resize-y`}
                    />
                  </label>
                ))}
                <button
                  type="button"
                  onClick={() => void copiar('reel', guionCompleto(kit.reel))}
                  className="boton boton-primario h-10 w-full px-4 text-sm"
                >
                  {copiado === 'reel' ? (
                    <>
                      <IconoCheck width={16} height={16} /> Guion copiado
                    </>
                  ) : (
                    <>
                      <IconoCopiar width={16} height={16} /> Copiar guion completo
                    </>
                  )}
                </button>
              </div>
            )}

            {seccion === 'carrusel' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={CLASE_ETIQUETA}>Fondo</span>
                  {FONDOS_TARJETA.map((opcion) => (
                    <button
                      key={opcion.clave}
                      type="button"
                      onClick={() => cambiarFondo(opcion.clave)}
                      aria-pressed={fondo === opcion.clave}
                      className={`boton h-8 px-2.5 text-xs ${
                        fondo === opcion.clave ? 'boton-primario' : 'boton-outline'
                      }`}
                    >
                      {opcion.nombre}
                    </button>
                  ))}
                </div>

                <div className="flex h-44 items-center justify-center rounded-xl border border-borde bg-realce/50 p-2">
                  <canvas
                    ref={slideCanvasRef}
                    width={FORMATO_CARRUSEL.ancho}
                    height={FORMATO_CARRUSEL.alto}
                    aria-label={`Vista previa del slide ${indiceSlide + 1}`}
                    className="max-h-full max-w-full rounded-md border border-borde"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {kit.slides.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSlideActiva(i)}
                      aria-pressed={indiceSlide === i}
                      className={`boton h-8 px-2.5 text-xs ${
                        indiceSlide === i ? 'boton-primario' : 'boton-outline'
                      }`}
                    >
                      Slide {i + 1}
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  {kit.slides.map((slide, i) => (
                    <div
                      key={i}
                      onFocus={() => setSlideActiva(i)}
                      className="rounded-xl border border-borde bg-fondo p-3"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className={CLASE_ETIQUETA}>Slide {i + 1}</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void descargarSlide(i)}
                            className="boton boton-ghost h-8 px-2.5 text-xs"
                          >
                            Descargar PNG
                          </button>
                          {kit.slides.length > 1 && (
                            <button
                              type="button"
                              onClick={() => quitarSlide(i)}
                              className="boton boton-ghost boton-tenue h-8 px-2 text-xs"
                              aria-label={`Quitar slide ${i + 1}`}
                            >
                              Quitar
                            </button>
                          )}
                        </div>
                      </div>
                      <input
                        value={slide.titulo}
                        onChange={(e) => actualizarSlide(i, 'titulo', e.target.value)}
                        placeholder="Título del slide"
                        aria-label={`Título del slide ${i + 1}`}
                        className={CLASE_CAMPO}
                      />
                      <textarea
                        rows={2}
                        value={slide.texto}
                        onChange={(e) => actualizarSlide(i, 'texto', e.target.value)}
                        placeholder="Texto del slide"
                        aria-label={`Texto del slide ${i + 1}`}
                        className={`${CLASE_CAMPO} mt-1.5 resize-y`}
                      />
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={agregarSlide}
                    className="boton boton-ghost h-9 px-3 text-xs"
                  >
                    + Agregar slide
                  </button>
                  <button
                    type="button"
                    onClick={() => void descargarTodas()}
                    disabled={descargando}
                    className="boton boton-primario h-9 px-3 text-xs"
                  >
                    {descargando ? 'Descargando…' : 'Descargar todas (PNG)'}
                  </button>
                </div>
                <p className="text-[11px] leading-5 text-tenue">
                  Si el navegador bloquea varias descargas seguidas, permití descargas múltiples o
                  bajalas una por una.
                </p>
              </div>
            )}

            {seccion === 'hilox' && (
              <div className="space-y-3">
                {kit.hiloX.map((tweet, i) => (
                  <div key={i}>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className={CLASE_ETIQUETA}>Publicación {i + 1}</span>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[11px] ${
                            tweet.length > 280 ? 'text-red-500' : 'text-tenue'
                          }`}
                        >
                          {tweet.length}/280
                        </span>
                        {kit.hiloX.length > 1 && (
                          <button
                            type="button"
                            onClick={() => quitarTweet(i)}
                            className="boton boton-ghost boton-tenue h-7 px-2 text-[11px]"
                            aria-label={`Quitar publicación ${i + 1}`}
                          >
                            Quitar
                          </button>
                        )}
                      </div>
                    </div>
                    <textarea
                      rows={3}
                      value={tweet}
                      onChange={(e) => actualizarHilo(i, e.target.value)}
                      aria-label={`Publicación ${i + 1} del hilo`}
                      className={`${CLASE_CAMPO} resize-y`}
                    />
                  </div>
                ))}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={agregarTweet}
                    className="boton boton-ghost h-9 px-3 text-xs"
                  >
                    + Agregar publicación
                  </button>
                  <button
                    type="button"
                    onClick={() => void copiar('hilo', kit.hiloX.join('\n\n'))}
                    className="boton boton-primario h-9 px-3 text-xs"
                  >
                    {copiado === 'hilo' ? 'Hilo copiado ✓' : 'Copiar hilo completo'}
                  </button>
                </div>
              </div>
            )}

            {seccion === 'whatsapp' && (
              <div className="space-y-3">
                <label className="block">
                  <span className={CLASE_ETIQUETA}>Mensaje para WhatsApp</span>
                  <textarea
                    rows={5}
                    value={kit.whatsapp}
                    onChange={(e) => actualizar({ whatsapp: e.target.value })}
                    aria-label="Mensaje para WhatsApp"
                    className={`${CLASE_CAMPO} mt-1 resize-y`}
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void copiar('whatsapp', kit.whatsapp)}
                    className="boton boton-primario h-9 px-3 text-xs"
                  >
                    {copiado === 'whatsapp' ? 'Copiado ✓' : 'Copiar mensaje'}
                  </button>
                  {publicada && slug && (
                    <button
                      type="button"
                      onClick={() =>
                        void copiar(
                          'whatsapp-enlace',
                          `${kit.whatsapp}\n\n${baseSitio}/reflexion/${slug}`,
                        )
                      }
                      className="boton boton-outline h-9 px-3 text-xs"
                    >
                      {copiado === 'whatsapp-enlace' ? 'Copiado ✓' : 'Copiar mensaje + enlace'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void descargarImagenWhatsapp()}
                    className="boton boton-outline h-9 px-3 text-xs"
                  >
                    Descargar imagen WhatsApp
                  </button>
                </div>
                <p className="text-[11px] leading-5 text-tenue">
                  Para tu Canal de WhatsApp o Estado: copiá el mensaje, sumá el enlace del artículo
                  y la imagen vertical (1080×1920, fondo {fondo}).
                </p>
              </div>
            )}

            {seccion === 'audio' && (
              <div className="space-y-3">
                <p className="text-xs leading-5 text-tenue">
                  Narra esta reflexión con tu voz clonada de ElevenLabs y guarda el MP3. Usa las
                  claves configuradas en el servidor (ELEVENLABS_API_KEY y ELEVENLABS_VOICE_ID).
                </p>
                <button
                  type="button"
                  onClick={() => void generarAudio()}
                  disabled={generandoAudio}
                  className="boton boton-primario h-10 w-full px-4 text-sm"
                >
                  {generandoAudio
                    ? 'Generando audio…'
                    : kit.audioUrl
                      ? 'Volver a generar audio'
                      : 'Generar audio con tu voz'}
                </button>
                {errorAudio && (
                  <p role="alert" className="text-xs text-red-500">
                    {errorAudio}
                  </p>
                )}
                {kit.audioUrl && (
                  <div className="space-y-2 rounded-xl border border-borde bg-fondo p-3">
                    <audio controls src={kit.audioUrl} className="w-full" />
                    <a
                      href={kit.audioUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="boton boton-outline h-9 px-3 text-xs"
                    >
                      Abrir / descargar MP3
                    </a>
                  </div>
                )}
              </div>
            )}

            {seccion === 'clip' && (
              <div className="space-y-3">
                <p className="text-xs leading-5 text-tenue">
                  Clip vertical de 20 segundos (1080×1920) con tres escenas: título, idea y cierre
                  con el dominio. Si ya generaste el audio, se incluye tu voz. Se graba en tu
                  navegador.
                </p>
                <button
                  type="button"
                  onClick={() => void generarClip()}
                  disabled={generandoClip}
                  className="boton boton-primario h-10 w-full px-4 text-sm"
                >
                  {generandoClip
                    ? 'Grabando clip… (20 s)'
                    : clipUrl
                      ? 'Volver a generar clip'
                      : 'Generar clip corto'}
                </button>
                {errorClip && (
                  <p role="alert" className="text-xs text-red-500">
                    {errorClip}
                  </p>
                )}
                {clipUrl && (
                  <div className="space-y-2 rounded-xl border border-borde bg-fondo p-3">
                    <video controls src={clipUrl} className="max-h-96 w-full rounded-lg bg-black" />
                    <a
                      href={clipUrl}
                      download={`${slug || 'reflexion'}-clip.${clipExtension}`}
                      className="boton boton-primario h-9 px-3 text-xs"
                    >
                      Descargar clip (.{clipExtension})
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>

          {errorGeneral && (
            <p role="alert" className="shrink-0 border-t border-borde px-4 py-2 text-xs text-red-500">
              {errorGeneral}
            </p>
          )}
        </>
      )}
    </aside>
  )
}

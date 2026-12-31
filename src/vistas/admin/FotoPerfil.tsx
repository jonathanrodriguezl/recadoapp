'use client'

import { useField } from '@payloadcms/ui'
import { useRef, useState, type ChangeEvent } from 'react'

const LADO_MAXIMO = 512
// JRL: el campo admite hasta 500 000 caracteres; dejamos margen y achicamos la imagen si hace falta
const LIMITE_CARACTERES = 380_000

function dibujar(imagen: HTMLImageElement, lado: number): HTMLCanvasElement {
  const escala = Math.min(1, lado / Math.max(imagen.width, imagen.height))
  const ancho = Math.max(1, Math.round(imagen.width * escala))
  const alto = Math.max(1, Math.round(imagen.height * escala))

  const lienzo = document.createElement('canvas')
  lienzo.width = ancho
  lienzo.height = alto
  const contexto = lienzo.getContext('2d')
  if (!contexto) throw new Error('El navegador no permitió procesar la imagen.')
  contexto.drawImage(imagen, 0, 0, ancho, alto)
  return lienzo
}

function codificar(lienzo: HTMLCanvasElement, calidad: number): string {
  const webp = lienzo.toDataURL('image/webp', calidad)
  return webp.startsWith('data:image/webp') ? webp : lienzo.toDataURL('image/jpeg', calidad)
}

/** Redimensiona la foto en el navegador y la devuelve como data URL (webp o jpeg) para guardarla en la base. */
async function optimizarFoto(archivo: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolver, rechazar) => {
    const lector = new FileReader()
    lector.onload = () => resolver(String(lector.result))
    lector.onerror = () => rechazar(new Error('No se pudo leer la imagen.'))
    lector.readAsDataURL(archivo)
  })

  const imagen = await new Promise<HTMLImageElement>((resolver, rechazar) => {
    const img = new Image()
    img.onload = () => resolver(img)
    img.onerror = () => rechazar(new Error('La imagen no es válida.'))
    img.src = dataUrl
  })

  let lado = LADO_MAXIMO
  let calidad = 0.82
  let resultado = ''

  // JRL: si la foto pesa mucho, baja calidad y luego tamaño hasta entrar en el límite del campo
  for (let intento = 0; intento < 8; intento++) {
    resultado = codificar(dibujar(imagen, lado), calidad)
    if (resultado.length <= LIMITE_CARACTERES) return resultado
    if (calidad > 0.6) calidad -= 0.1
    else lado = Math.max(128, Math.round(lado * 0.8))
  }

  if (resultado.length > LIMITE_CARACTERES) {
    throw new Error('La foto sigue siendo muy pesada; prueba con una imagen más liviana o pega una URL.')
  }
  return resultado
}

/** Componente de campo para el global Perfil: sube, optimiza, muestra vista previa o acepta una URL. */
export function FotoPerfil({ path }: { path: string }) {
  const { value, setValue } = useField<string>({ path })
  const entradaRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  const foto = typeof value === 'string' ? value : ''
  const esData = foto.startsWith('data:')
  const urlExterna = /^https?:\/\//i.test(foto) ? foto : ''

  async function alElegirArchivo(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0]
    evento.target.value = ''
    if (!archivo) return
    if (!archivo.type.startsWith('image/')) {
      setError('El archivo debe ser una imagen.')
      return
    }

    setCargando(true)
    setError('')
    try {
      setValue(await optimizarFoto(archivo))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo procesar la imagen.')
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="reflex-foto">
      <div className="reflex-foto__vista">
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element -- JRL: vista previa de data URL o URL externa
          <img src={foto} alt="Vista previa de la foto del autor" className="reflex-foto__imagen" />
        ) : (
          <span className="reflex-foto__vacia">Sin foto</span>
        )}
      </div>

      <div className="reflex-foto__acciones">
        <input
          ref={entradaRef}
          type="file"
          accept="image/*"
          className="reflex-accesos-sr"
          onChange={(e) => void alElegirArchivo(e)}
          tabIndex={-1}
          aria-hidden="true"
        />
        <button
          type="button"
          onClick={() => entradaRef.current?.click()}
          disabled={cargando}
          className="reflex-accesos__boton reflex-accesos__boton--primario"
        >
          {cargando ? 'Optimizando…' : foto ? 'Cambiar foto' : 'Subir foto'}
        </button>
        {foto && (
          <button type="button" onClick={() => setValue('')} className="reflex-accesos__boton">
            Quitar
          </button>
        )}
        <input
          type="text"
          value={urlExterna}
          onChange={(e) => setValue(e.target.value)}
          placeholder="…o pega una URL de imagen (https://…)"
          aria-label="URL de la foto del autor"
          className="reflex-foto__url"
        />
      </div>

      {error && (
        <p className="reflex-foto__error" role="alert">
          {error}
        </p>
      )}

      <p className="reflex-foto__ayuda">
        La imagen se reduce a 512 px y se guarda en la base; no hace falta configurar almacenamiento.
        {esData ? ' Foto guardada como archivo optimizado.' : ''}
      </p>
    </div>
  )
}

export interface FormatoImagen {
  clave: string
  nombre: string
  red: string
  ancho: number
  alto: number
}

/** Tamaños listos para publicar en cada red (los mismos que piden sus compositores). */
export const FORMATOS_IMAGEN: FormatoImagen[] = [
  { clave: 'whatsapp-estado', nombre: 'WhatsApp Estado', red: 'WhatsApp', ancho: 1080, alto: 1920 },
  {
    clave: 'instagram-threads',
    nombre: 'Instagram / Threads',
    red: 'Instagram y Threads',
    ancho: 1080,
    alto: 1350,
  },
  {
    clave: 'instagram-cuadrado',
    nombre: 'Instagram cuadrado',
    red: 'Instagram',
    ancho: 1080,
    alto: 1080,
  },
  { clave: 'facebook', nombre: 'Facebook', red: 'Facebook', ancho: 1200, alto: 630 },
  { clave: 'x', nombre: 'X', red: 'X', ancho: 1600, alto: 900 },
]

export const FORMATO_POR_DEFECTO = FORMATOS_IMAGEN[1]

export type FondoTarjeta = 'negro' | 'blanco' | 'amarillo'

export const FONDOS_TARJETA: { clave: FondoTarjeta; nombre: string }[] = [
  { clave: 'negro', nombre: 'Negro' },
  { clave: 'blanco', nombre: 'Blanco' },
  { clave: 'amarillo', nombre: 'Amarillo' },
]

export interface PaletaTarjeta {
  fondo: string
  texto: string
  resumen: string
  tenue: string
  linea: string
  avatarFondo: string
  avatarTexto: string
}

/** Paletas de la tarjeta según el fondo elegido; el amarillo es el acento de la app. */
export const PALETAS_TARJETA: Record<FondoTarjeta, PaletaTarjeta> = {
  negro: {
    fondo: '#171717',
    texto: '#f5f2ec',
    resumen: '#cfc9bd',
    tenue: '#b8b3a8',
    linea: 'rgba(245,242,236,0.22)',
    avatarFondo: '#f5f2ec',
    avatarTexto: '#171717',
  },
  blanco: {
    fondo: '#ffffff',
    texto: '#171717',
    resumen: '#3f3f3f',
    tenue: '#6b6b6b',
    linea: 'rgba(23,23,23,0.15)',
    avatarFondo: '#facc15',
    avatarTexto: '#171717',
  },
  amarillo: {
    fondo: '#facc15',
    texto: '#171717',
    resumen: '#2f2a12',
    tenue: '#4a3f0c',
    linea: 'rgba(23,23,23,0.28)',
    avatarFondo: '#171717',
    avatarTexto: '#facc15',
  },
}

export function nombreArchivoImagen(slug: string, clave: string): string {
  const base = (slug || 'reflexion')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${base || 'reflexion'}-${clave}.png`
}

/** Parte un texto en líneas que caben en `anchoMaximo` según la función `medir`. */
export function envolverTexto(
  texto: string,
  anchoMaximo: number,
  medir: (linea: string) => number,
): string[] {
  const palabras = texto
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter((p) => p.length > 0)
  if (palabras.length === 0) return []

  const lineas: string[] = []
  let actual = ''

  const agregarPalabra = (palabra: string) => {
    const candidata = actual ? `${actual} ${palabra}` : palabra
    if (medir(candidata) <= anchoMaximo) {
      actual = candidata
      return
    }
    if (actual) {
      lineas.push(actual)
      actual = ''
    }
    // JRL: palabra más larga que toda la línea: se corta por caracteres
    if (medir(palabra) > anchoMaximo) {
      let trozo = ''
      for (const letra of palabra) {
        if (trozo && medir(trozo + letra) > anchoMaximo) {
          lineas.push(trozo)
          trozo = letra
        } else {
          trozo += letra
        }
      }
      actual = trozo
      return
    }
    actual = palabra
  }

  for (const palabra of palabras) agregarPalabra(palabra)
  if (actual) lineas.push(actual)
  return lineas
}

/** Deja solo `maximo` líneas y recorta la última con puntos suspensivos. */
export function recortarLineas(
  lineas: string[],
  maximo: number,
  anchoMaximo: number,
  medir: (linea: string) => number,
): string[] {
  if (maximo <= 0) return []
  if (lineas.length <= maximo) return [...lineas]

  const recortadas = lineas.slice(0, maximo)
  const ultima = recortadas[recortadas.length - 1]
  let texto = ultima
  while (texto.length > 1 && medir(`${texto.trimEnd()}…`) > anchoMaximo) {
    texto = texto.slice(0, -1)
  }
  recortadas[recortadas.length - 1] = `${texto.trimEnd()}…`
  return recortadas
}

export interface DatosTarjeta {
  ancho: number
  alto: number
  titulo: string
  resumen: string
}

export interface DisposicionTarjeta {
  ancho: number
  alto: number
  margen: number
  tamAvatar: number
  tamAutor: number
  tamSitio: number
  tamTitulo: number
  tamResumen: number
  tamEnlace: number
  fuenteAutor: string
  fuenteSitio: string
  fuenteTitulo: string
  fuenteResumen: string
  fuenteEnlace: string
  lineasTitulo: string[]
  lineasResumen: string[]
  tituloY: number
  resumenY: number
  yPie: number
}

export const FAMILIA_TARJETA = "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif"

/**
 * Calcula tamaños, líneas y posiciones de la tarjeta para que título y resumen entren siempre
 * en el formato elegido. `medir` la provee el canvas (o un doble en las pruebas).
 */
export function calcularDisposicion(
  datos: DatosTarjeta,
  medir: (texto: string, fuente: string) => number,
  familia: string = FAMILIA_TARJETA,
): DisposicionTarjeta {
  const ancho = datos.ancho
  const alto = datos.alto
  const margen = Math.round(Math.min(ancho, alto) * 0.075)
  const anchoUtil = ancho - margen * 2

  const tamAvatar = Math.round(margen * 0.95)
  const tamAutor = Math.max(22, Math.round(Math.min(ancho * 0.03, alto * 0.042)))
  const tamSitio = Math.max(16, Math.round(Math.min(ancho * 0.021, alto * 0.03)))
  const tamEnlace = Math.max(20, Math.round(Math.min(ancho * 0.028, alto * 0.036)))

  const yInicioContenido = margen + tamAvatar + Math.round(margen * 0.9)
  const altoPie = tamEnlace + Math.round(margen * 0.35)
  const yFinContenido = alto - margen - altoPie - Math.round(margen * 0.5)
  const altoDisponible = Math.max(60, yFinContenido - yInicioContenido)

  const fuentes = (tamTitulo: number, tamResumen: number) => ({
    fuenteTitulo: `700 ${tamTitulo}px ${familia}`,
    fuenteResumen: `400 ${tamResumen}px ${familia}`,
  })

  const titulo = datos.titulo.trim() || 'Sin título'
  const resumen = datos.resumen.replace(/\s+/g, ' ').trim()

  let tamTitulo = Math.round(Math.min(ancho * 0.07, alto * 0.115))
  let tamResumen = Math.round(Math.min(ancho * 0.033, alto * 0.045))
  let fuentesActuales = fuentes(tamTitulo, tamResumen)
  let lineasTitulo = envolverTexto(titulo, anchoUtil, (t) =>
    medir(t, fuentesActuales.fuenteTitulo),
  )

  const alturaTitulo = (tam: number) => tam * 1.14
  while (
    tamTitulo > 28 &&
    (lineasTitulo.length > 6 ||
      lineasTitulo.length * alturaTitulo(tamTitulo) > altoDisponible * 0.58)
  ) {
    tamTitulo -= 3
    fuentesActuales = fuentes(tamTitulo, tamResumen)
    lineasTitulo = envolverTexto(titulo, anchoUtil, (t) =>
      medir(t, fuentesActuales.fuenteTitulo),
    )
  }

  const altoTitulo = lineasTitulo.length * alturaTitulo(tamTitulo)
  const separacion = Math.round(margen * 0.5)
  const altoResumenDisponible = Math.max(0, altoDisponible - altoTitulo - separacion)
  const alturaResumen = (tam: number) => tam * 1.45
  let lineasResumen = resumen
    ? envolverTexto(resumen, anchoUtil, (t) => medir(t, fuentesActuales.fuenteResumen))
    : []

  while (
    lineasResumen.length > 0 &&
    tamResumen > 20 &&
    lineasResumen.length * alturaResumen(tamResumen) > altoResumenDisponible
  ) {
    tamResumen -= 2
    fuentesActuales = fuentes(tamTitulo, tamResumen)
    lineasResumen = envolverTexto(resumen, anchoUtil, (t) =>
      medir(t, fuentesActuales.fuenteResumen),
    )
  }

  if (lineasResumen.length > 0) {
    const maximoLineas = Math.max(
      1,
      Math.floor(altoResumenDisponible / alturaResumen(tamResumen)),
    )
    if (lineasResumen.length > maximoLineas) {
      lineasResumen = recortarLineas(lineasResumen, maximoLineas, anchoUtil, (t) =>
        medir(t, fuentesActuales.fuenteResumen),
      )
    }
  }

  const altoResumen = lineasResumen.length * alturaResumen(tamResumen)
  const altoBloque = altoTitulo + (lineasResumen.length > 0 ? separacion + altoResumen : 0)
  const inicioBloque = yInicioContenido + Math.max(0, (altoDisponible - altoBloque) / 2)

  return {
    ancho,
    alto,
    margen,
    tamAvatar,
    tamAutor,
    tamSitio,
    tamTitulo,
    tamResumen,
    tamEnlace,
    fuenteAutor: `600 ${tamAutor}px ${familia}`,
    fuenteSitio: `600 ${tamSitio}px ${familia}`,
    fuenteTitulo: fuentesActuales.fuenteTitulo,
    fuenteResumen: fuentesActuales.fuenteResumen,
    fuenteEnlace: `500 ${tamEnlace}px ${familia}`,
    lineasTitulo,
    lineasResumen,
    tituloY: Math.round(inicioBloque),
    resumenY: Math.round(inicioBloque + altoTitulo + separacion),
    yPie: alto - margen - Math.round(tamEnlace * 1.1),
  }
}

export type FormatoMarkdown =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'negrita'
  | 'cursiva'
  | 'codigo'
  | 'lista'
  | 'listaNumerada'
  | 'cita'
  | 'enlace'

export interface ResultadoFormato {
  texto: string
  inicio: number
  fin: number
}

const PREFIJO_TITULO: Record<'h1' | 'h2' | 'h3', string> = {
  h1: '# ',
  h2: '## ',
  h3: '### ',
}

function inicioDeLinea(texto: string, posicion: number): number {
  const salto = texto.lastIndexOf('\n', Math.max(0, posicion - 1))
  return salto === -1 ? 0 : salto + 1
}

/** Aplica o quita un prefijo de línea (título, lista, cita) a todas las líneas seleccionadas. */
function alternarPrefijo(
  texto: string,
  inicio: number,
  fin: number,
  prefijo: string,
  detectar: RegExp,
): ResultadoFormato {
  // JRL: el prefijo va al inicio de cada línea tocada por la selección, aunque esté parcial
  const desde = inicioDeLinea(texto, inicio)
  const posicionFinal =
    fin > inicio ? (texto[fin - 1] === '\n' ? Math.max(desde, fin - 2) : fin - 1) : inicio
  const salto = texto.indexOf('\n', Math.max(desde, posicionFinal))
  const hasta = salto === -1 ? texto.length : salto
  const bloque = texto.slice(desde, hasta)
  const lineas = bloque.split('\n')
  const todasConPrefijo = lineas.filter((l) => l.trim().length > 0).every((l) => detectar.test(l))
  const nuevas = lineas.map((linea) => {
    if (linea.trim().length === 0) return linea
    if (todasConPrefijo) return linea.replace(detectar, '')
    return `${prefijo}${linea.replace(detectar, '')}`
  })
  const reemplazo = nuevas.join('\n')
  const nuevoTexto = texto.slice(0, desde) + reemplazo + texto.slice(hasta)
  return {
    texto: nuevoTexto,
    inicio: desde,
    fin: desde + reemplazo.length,
  }
}

/** Alterna un envoltorio en línea (negrita, cursiva, código) alrededor de la selección. */
function alternarEnvoltorio(
  texto: string,
  inicio: number,
  fin: number,
  marca: string,
  marcador: string,
): ResultadoFormato {
  const seleccion = texto.slice(inicio, fin)
  const antes = texto.slice(Math.max(0, inicio - marca.length), inicio)
  const despues = texto.slice(fin, fin + marca.length)

  // JRL: si la selección ya está envuelta por la marca, se quita
  if (antes === marca && despues === marca) {
    return {
      texto: texto.slice(0, inicio - marca.length) + seleccion + texto.slice(fin + marca.length),
      inicio: inicio - marca.length,
      fin: fin - marca.length,
    }
  }
  if (seleccion.length >= marca.length * 2 && seleccion.startsWith(marca) && seleccion.endsWith(marca)) {
    const interior = seleccion.slice(marca.length, seleccion.length - marca.length)
    return {
      texto: texto.slice(0, inicio) + interior + texto.slice(fin),
      inicio,
      fin: inicio + interior.length,
    }
  }

  const contenido = seleccion.length > 0 ? seleccion : marcador
  const nuevoTexto = texto.slice(0, inicio) + marca + contenido + marca + texto.slice(fin)
  const inicioInterior = inicio + marca.length
  return {
    texto: nuevoTexto,
    inicio: inicioInterior,
    fin: inicioInterior + contenido.length,
  }
}

/**
 * Aplica un formato Markdown sobre la selección (o la línea/cursor actual) y devuelve
 * el texto nuevo con la selección que debe quedar seleccionada en el textarea.
 */
export function aplicarFormatoMarkdown(entrada: {
  texto: string
  inicio: number
  fin: number
  formato: FormatoMarkdown
}): ResultadoFormato {
  const { texto, formato } = entrada
  const inicio = Math.max(0, Math.min(entrada.inicio, texto.length))
  const fin = Math.max(inicio, Math.min(entrada.fin, texto.length))

  switch (formato) {
    case 'h1':
    case 'h2':
    case 'h3':
      return alternarPrefijo(
        texto,
        inicio,
        fin,
        PREFIJO_TITULO[formato],
        /^\s*#{1,6}\s+/,
      )
    case 'lista':
      return alternarPrefijo(texto, inicio, fin, '- ', /^\s*[-*+]\s+/)
    case 'listaNumerada':
      return alternarPrefijo(texto, inicio, fin, '1. ', /^\s*\d+[.)]\s+/)
    case 'cita':
      return alternarPrefijo(texto, inicio, fin, '> ', /^\s*>\s?/)
    case 'negrita':
      return alternarEnvoltorio(texto, inicio, fin, '**', 'texto en negrita')
    case 'cursiva':
      return alternarEnvoltorio(texto, inicio, fin, '*', 'texto en cursiva')
    case 'codigo':
      return alternarEnvoltorio(texto, inicio, fin, '`', 'código')
    case 'enlace': {
      const seleccion = texto.slice(inicio, fin)
      const visible = seleccion.length > 0 ? seleccion : 'texto del enlace'
      const reemplazo = `[${visible}](https://)`
      return {
        texto: texto.slice(0, inicio) + reemplazo + texto.slice(fin),
        inicio: inicio + 1,
        fin: inicio + 1 + visible.length,
      }
    }
    default:
      return { texto, inicio, fin }
  }
}

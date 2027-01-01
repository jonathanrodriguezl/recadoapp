// JRL: renderizador propio y mínimo para no sumar dependencias. Escapa todo el HTML antes de formatear.

export function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Aplica formato en línea sobre texto ya escapado. */
function enLinea(texto: string): string {
  return texto
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, '<em>$1</em>')
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
    )
}

/**
 * Markdown básico (títulos, párrafos, listas, citas, negrita, cursiva, enlaces y código) a HTML seguro.
 * `nivelMinimo: 2` degrada los títulos un nivel para que `#` sea `<h2>` cuando la página ya tiene su `<h1>`.
 */
export function renderizarMarkdown(markdown: string, opciones?: { nivelMinimo?: number }): string {
  const desplazamiento = Math.max(0, (opciones?.nivelMinimo ?? 1) - 1)
  const lineas = markdown.replace(/\r\n?/g, '\n').split('\n')
  const salida: string[] = []
  let parrafo: string[] = []
  let cita: string[] = []
  let lista: 'ul' | 'ol' | null = null

  const cerrarParrafo = () => {
    if (parrafo.length > 0) {
      salida.push(`<p>${parrafo.map(enLinea).join('<br>')}</p>`)
      parrafo = []
    }
  }
  const cerrarCita = () => {
    if (cita.length > 0) {
      salida.push(`<blockquote><p>${cita.map(enLinea).join('<br>')}</p></blockquote>`)
      cita = []
    }
  }
  const cerrarLista = () => {
    if (lista) {
      salida.push(`</${lista}>`)
      lista = null
    }
  }
  const cerrarTodo = () => {
    cerrarParrafo()
    cerrarCita()
    cerrarLista()
  }

  for (const linea of lineas) {
    const limpia = linea.trimEnd()

    if (limpia.trim() === '') {
      cerrarTodo()
      continue
    }

    const titulo = /^(#{1,6})\s+(.+)$/.exec(limpia)
    if (titulo) {
      cerrarTodo()
      const nivel = Math.min(6, titulo[1].length + desplazamiento)
      salida.push(`<h${nivel}>${enLinea(escaparHtml(titulo[2]))}</h${nivel}>`)
      continue
    }

    if (/^\s*(---+|\*\*\*+)\s*$/.test(limpia)) {
      cerrarTodo()
      salida.push('<hr>')
      continue
    }

    if (/^\s*>\s?/.test(limpia)) {
      cerrarParrafo()
      cerrarLista()
      cita.push(escaparHtml(limpia.replace(/^\s*>\s?/, '')))
      continue
    }

    const vineta = /^\s*[-*+]\s+(.+)$/.exec(limpia)
    if (vineta) {
      cerrarParrafo()
      cerrarCita()
      if (lista !== 'ul') {
        cerrarLista()
        salida.push('<ul>')
        lista = 'ul'
      }
      salida.push(`<li>${enLinea(escaparHtml(vineta[1]))}</li>`)
      continue
    }

    const numerada = /^\s*\d+[.)]\s+(.+)$/.exec(limpia)
    if (numerada) {
      cerrarParrafo()
      cerrarCita()
      if (lista !== 'ol') {
        cerrarLista()
        salida.push('<ol>')
        lista = 'ol'
      }
      salida.push(`<li>${enLinea(escaparHtml(numerada[1]))}</li>`)
      continue
    }

    cerrarLista()
    cerrarCita()
    parrafo.push(escaparHtml(limpia))
  }

  cerrarTodo()
  return salida.join('\n')
}

/** Texto corrido sin marcas de markdown, para extractos y metadatos. */
export function textoPlano(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+[.)]\s+/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Extracto de texto plano cortado en un espacio, con puntos suspensivos si se recorta. */
export function resumirTexto(markdown: string, maximo = 160): string {
  const texto = textoPlano(markdown)
  if (texto.length <= maximo) return texto
  const corte = texto.slice(0, maximo)
  const ultimoEspacio = corte.lastIndexOf(' ')
  const base = (ultimoEspacio > maximo * 0.6 ? corte.slice(0, ultimoEspacio) : corte).replace(
    /[\s,.;:]+$/,
    '',
  )
  return `${base}…`
}

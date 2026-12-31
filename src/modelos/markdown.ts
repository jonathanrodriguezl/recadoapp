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
      '<a href="$2" target="_blank" rel="noopener noreferrer nofollow">$1</a>',
    )
}

/** Markdown básico (títulos, párrafos, listas, citas, negrita, cursiva, enlaces y código) a HTML seguro. */
export function renderizarMarkdown(markdown: string): string {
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

    const titulo = /^(#{1,4})\s+(.+)$/.exec(limpia)
    if (titulo) {
      cerrarTodo()
      const nivel = titulo[1].length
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

'use client'

import { useField } from '@payloadcms/ui'
import { aplicarFormatoMarkdown, type FormatoMarkdown } from '@/modelos/markdownEdicion'

const BOTONES: { formato: FormatoMarkdown; texto: string; titulo: string; clase?: string }[] = [
  { formato: 'h1', texto: 'H1', titulo: 'Título nivel 1 (#)' },
  { formato: 'h2', texto: 'H2', titulo: 'Título nivel 2 (##)' },
  { formato: 'h3', texto: 'H3', titulo: 'Título nivel 3 (###)' },
  { formato: 'negrita', texto: 'B', titulo: 'Negrita', clase: 'reflex-md-barra__boton--fuerte' },
  { formato: 'cursiva', texto: 'I', titulo: 'Cursiva', clase: 'reflex-md-barra__boton--cursiva' },
  { formato: 'lista', texto: '• Lista', titulo: 'Lista con viñetas' },
  { formato: 'listaNumerada', texto: '1. Lista', titulo: 'Lista numerada' },
  { formato: 'cita', texto: '❝ Cita', titulo: 'Cita' },
  { formato: 'enlace', texto: 'Enlace', titulo: 'Insertar enlace Markdown' },
  { formato: 'codigo', texto: 'Código', titulo: 'Código en línea' },
]

function buscarTextareaContenido(): HTMLTextAreaElement | null {
  return (
    document.querySelector<HTMLTextAreaElement>('textarea[name="content"]') ??
    document.querySelector<HTMLTextAreaElement>('#field-content textarea') ??
    document.querySelector<HTMLTextAreaElement>('textarea[id="field-content"]')
  )
}

/**
 * JRL: barra de formato Markdown para el campo «Contenido» del admin de Payload.
 * Toma la selección real del textarea (o el final del texto) y aplica el formato con un clic.
 */
export function BarraMarkdownEnAdmin() {
  const contenido = useField<string>({ path: 'content' })
  const valor = typeof contenido.value === 'string' ? contenido.value : ''

  function aplicar(formato: FormatoMarkdown) {
    const area = buscarTextareaContenido()
    const inicio = area?.selectionStart ?? valor.length
    const fin = area?.selectionEnd ?? valor.length
    const resultado = aplicarFormatoMarkdown({ texto: valor, inicio, fin, formato })
    contenido.setValue(resultado.texto)
    requestAnimationFrame(() => {
      const nuevoArea = buscarTextareaContenido()
      if (!nuevoArea) return
      nuevoArea.focus()
      nuevoArea.setSelectionRange(resultado.inicio, resultado.fin)
    })
  }

  return (
    <div className="reflex-md-barra" role="toolbar" aria-label="Formato Markdown">
      {BOTONES.map(({ formato, texto, titulo, clase = '' }) => (
        <button
          key={formato}
          type="button"
          title={titulo}
          aria-label={titulo}
          onMouseDown={(evento) => evento.preventDefault()}
          onClick={() => aplicar(formato)}
          className={`reflex-ia-admin__boton reflex-md-barra__boton ${clase}`}
        >
          {texto}
        </button>
      ))}
    </div>
  )
}

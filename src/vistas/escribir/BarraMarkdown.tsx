'use client'

import type { RefObject } from 'react'
import { aplicarFormatoMarkdown, type FormatoMarkdown } from '@/modelos/markdownEdicion'

const BOTONES: { formato: FormatoMarkdown; texto: string; titulo: string; clase?: string }[] = [
  { formato: 'h1', texto: 'H1', titulo: 'Título nivel 1 (#)' },
  { formato: 'h2', texto: 'H2', titulo: 'Título nivel 2 (##)' },
  { formato: 'h3', texto: 'H3', titulo: 'Título nivel 3 (###)' },
  { formato: 'negrita', texto: 'B', titulo: 'Negrita (**texto**)', clase: 'font-bold' },
  { formato: 'cursiva', texto: 'I', titulo: 'Cursiva (*texto*)', clase: 'italic' },
  { formato: 'lista', texto: '• Lista', titulo: 'Lista con viñetas' },
  { formato: 'listaNumerada', texto: '1. Lista', titulo: 'Lista numerada' },
  { formato: 'cita', texto: '❝ Cita', titulo: 'Cita (>)' },
  { formato: 'enlace', texto: 'Enlace', titulo: 'Insertar enlace Markdown' },
  { formato: 'codigo', texto: 'Código', titulo: 'Código en línea (`texto`)' },
]

interface Props {
  textareaRef: RefObject<HTMLTextAreaElement | null>
  valor: string
  onCambiar: (nuevoTexto: string, seleccion: { inicio: number; fin: number }) => void
}

/** Barra de formato Markdown manual para el textarea del editor. */
export function BarraMarkdown({ textareaRef, valor, onCambiar }: Props) {
  function aplicar(formato: FormatoMarkdown) {
    const area = textareaRef.current
    const inicio = area?.selectionStart ?? valor.length
    const fin = area?.selectionEnd ?? valor.length
    const resultado = aplicarFormatoMarkdown({ texto: valor, inicio, fin, formato })
    onCambiar(resultado.texto, { inicio: resultado.inicio, fin: resultado.fin })
  }

  return (
    <div
      role="toolbar"
      aria-label="Formato Markdown"
      className="flex shrink-0 flex-wrap items-center gap-1 border-b border-borde pb-1.5"
    >
      {BOTONES.map(({ formato, texto, titulo, clase = '' }) => (
        <button
          key={formato}
          type="button"
          title={titulo}
          aria-label={titulo}
          onMouseDown={(evento) => evento.preventDefault()}
          onClick={() => aplicar(formato)}
          className={`boton boton-ghost h-8 px-2 text-xs ${clase}`}
        >
          {texto}
        </button>
      ))}
    </div>
  )
}

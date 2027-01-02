export interface ParteTexto {
  tipo: 'texto' | 'enlace'
  texto: string
  /** Solo en enlaces: URL completa lista para el href. */
  href?: string
}

const URL_REGEX = /(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+)/gi
const PUNTUACION_FINAL = /[.,;:!?)\]]+$/

/** Separa un texto en partes normales y enlaces http(s) o www. detectados automáticamente. */
export function dividirEnlaces(texto: string): ParteTexto[] {
  const partes: ParteTexto[] = []
  if (!texto) return partes

  let ultimo = 0
  URL_REGEX.lastIndex = 0
  let coincidencia: RegExpExecArray | null

  while ((coincidencia = URL_REGEX.exec(texto)) !== null) {
    const bruto = coincidencia[0]
    const final = PUNTUACION_FINAL.exec(bruto)
    const limpio = final ? bruto.slice(0, bruto.length - final[0].length) : bruto
    const inicio = coincidencia.index

    if (limpio.length === 0) continue
    if (inicio > ultimo) {
      partes.push({ tipo: 'texto', texto: texto.slice(ultimo, inicio) })
    }
    partes.push({
      tipo: 'enlace',
      texto: limpio,
      href: /^www\./i.test(limpio) ? `https://${limpio}` : limpio,
    })
    ultimo = inicio + limpio.length
    URL_REGEX.lastIndex = ultimo
  }

  if (ultimo < texto.length) {
    partes.push({ tipo: 'texto', texto: texto.slice(ultimo) })
  }

  return partes
}

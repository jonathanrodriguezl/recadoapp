export const ACENTO_POR_DEFECTO = '#facc15'
export const SOBRE_ACENTO_OSCURO = '#171717'
export const SOBRE_ACENTO_CLARO = '#ffffff'

/** Devuelve el color en minúsculas si es un hex de 6 dígitos válido; null si no. */
export function normalizarHex(valor: unknown): string | null {
  if (typeof valor !== 'string') return null
  const limpio = valor.trim().toLowerCase()
  return /^#[0-9a-f]{6}$/.test(limpio) ? limpio : null
}

/** Elige texto oscuro o blanco según la luminancia del acento para mantener buen contraste. */
export function colorSobreAcento(hex: string): string {
  const valido = normalizarHex(hex) ?? ACENTO_POR_DEFECTO
  const canales = [1, 3, 5].map((inicio) => parseInt(valido.slice(inicio, inicio + 2), 16) / 255)
  const lineal = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))
  const [r, g, b] = canales.map(lineal)
  const luminancia = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return luminancia > 0.36 ? SOBRE_ACENTO_OSCURO : SOBRE_ACENTO_CLARO
}

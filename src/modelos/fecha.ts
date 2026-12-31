/** Fecha larga en español: «31 de diciembre de 2026». Cadena vacía si no es una fecha válida. */
export function formatearFecha(iso: string | null | undefined): string {
  if (!iso) return ''
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return ''
  return fecha.toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' })
}

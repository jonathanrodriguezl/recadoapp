/** Fecha larga en español: «31 de diciembre de 2026». Cadena vacía si no es una fecha válida. */
export function formatearFecha(iso: string | null | undefined): string {
  if (!iso) return ''
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return ''
  return fecha.toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' })
}

/** Fecha breve para eventos: «vie, 15 ene · 19:00». Cadena vacía si no es una fecha válida. */
export function formatearFechaEvento(iso: string | null | undefined): string {
  if (!iso) return ''
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return ''
  const dia = fecha.toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' })
  const hora = fecha.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })
  return `${dia} · ${hora}`
}

/** Estados posibles de una campaña de correo masivo. */
export const ESTADOS_CAMPANA = ['borrador', 'enviando', 'enviada', 'error'] as const
export type EstadoCampana = (typeof ESTADOS_CAMPANA)[number]

export const ETIQUETAS_ESTADO: Record<EstadoCampana, string> = {
  borrador: 'Borrador',
  enviando: 'Enviando',
  enviada: 'Enviada',
  error: 'Con errores',
}

export const OPCIONES_ESTADO = ESTADOS_CAMPANA.map((valor) => ({
  label: ETIQUETAS_ESTADO[valor],
  value: valor,
}))

export function esEstadoCampana(valor: unknown): valor is EstadoCampana {
  return typeof valor === 'string' && (ESTADOS_CAMPANA as readonly string[]).includes(valor)
}

/** Solo un borrador o una campaña con errores puede volver a enviarse; nunca una que ya salió o está saliendo. */
export function sePuedeEnviar(estado: EstadoCampana): boolean {
  return estado === 'borrador' || estado === 'error'
}

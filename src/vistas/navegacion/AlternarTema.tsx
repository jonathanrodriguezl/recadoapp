'use client'

import { IconoLuna, IconoSol } from '@/vistas/escribir/Iconos'

/**
 * JRL: interruptor de tema para las páginas de servidor (estadísticas).
 * Repite el comportamiento del editor porque esa función vive dentro de un componente cliente.
 */
export function AlternarTema() {
  function alternarTema() {
    // JRL: el tema vive como clase en <html>; los íconos se muestran con CSS según .dark
    const nuevo = !document.documentElement.classList.contains('dark')
    document.documentElement.classList.toggle('dark', nuevo)
    try {
      localStorage.setItem('tema', nuevo ? 'oscuro' : 'claro')
    } catch {
      // JRL: sin localStorage el tema solo dura la sesión
    }
  }

  return (
    <button
      type="button"
      onClick={alternarTema}
      aria-label="Cambiar entre modo claro y oscuro"
      className="boton boton-ghost boton-tenue h-9 w-9 shrink-0 p-0"
    >
      <IconoSol className="hidden dark:block" />
      <IconoLuna className="dark:hidden" />
    </button>
  )
}

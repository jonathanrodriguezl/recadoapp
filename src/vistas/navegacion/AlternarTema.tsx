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
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-tenue transition-colors outline-none hover:bg-realce hover:text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto"
    >
      <IconoSol className="hidden dark:block" />
      <IconoLuna className="dark:hidden" />
    </button>
  )
}

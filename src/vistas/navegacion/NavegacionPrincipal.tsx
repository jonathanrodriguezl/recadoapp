import type { ComponentType, SVGProps } from 'react'
import {
  IconoCorreo,
  IconoEscribir,
  IconoEstadisticas,
  IconoExterno,
  IconoPanelAdmin,
} from '@/vistas/escribir/Iconos'

export type SeccionNavegacion = 'panel' | 'escribir' | 'estadisticas' | 'campanas'

interface Enlace {
  clave: SeccionNavegacion
  texto: string
  href: string
  titulo: string
  Icono: ComponentType<SVGProps<SVGSVGElement>>
}

// JRL: enlaces planos (<a>, no Link) para que /admin cargue completo; el sitio público se abre en otra pestaña
const ENLACES: Enlace[] = [
  {
    clave: 'panel',
    texto: 'Panel',
    href: '/admin',
    titulo: 'Ir al panel de administración',
    Icono: IconoPanelAdmin,
  },
  {
    clave: 'escribir',
    texto: 'Escribir',
    href: '/escribir',
    titulo: 'Ir al editor con IA',
    Icono: IconoEscribir,
  },
  {
    clave: 'estadisticas',
    texto: 'Estadísticas',
    href: '/estadisticas',
    titulo: 'Ver estadísticas',
    Icono: IconoEstadisticas,
  },
  {
    clave: 'campanas',
    texto: 'Campañas',
    href: '/campanas',
    titulo: 'Escribir y enviar campañas de correo',
    Icono: IconoCorreo,
  },
]

// JRL: pestañas de 36 px de alto para que el área táctil sea cómoda en móvil
const CLASE_PESTANA =
  'inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-sm font-medium transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto sm:px-2.5'
const CLASE_INACTIVA = 'text-tenue hover:bg-realce/60 hover:text-texto'

interface Props {
  activa: SeccionNavegacion
  /** Clases extra para el contenedor (por ejemplo, que ocupe una fila entera en móvil). */
  className?: string
}

/** Navegación superior compartida por el editor, las estadísticas y las campañas; marca la sección activa con aria-current. */
export function NavegacionPrincipal({ activa, className = '' }: Props) {
  return (
    <nav aria-label="Navegación principal" className={className}>
      {/* JRL: en pantallas muy angostas las pestañas se desplazan de lado en vez de desbordar; la barra se oculta */}
      <ul className="flex w-full items-center justify-between gap-0.5 overflow-x-auto [scrollbar-width:none] md:w-auto md:justify-start">
        {ENLACES.map(({ clave, texto, href, titulo, Icono }) => {
          const activaAqui = clave === activa
          return (
            <li key={clave} className="shrink-0">
              <a
                href={href}
                title={titulo}
                aria-current={activaAqui ? 'page' : undefined}
                className={`${CLASE_PESTANA} ${activaAqui ? 'bg-acento text-sobre-acento hover:bg-acento' : CLASE_INACTIVA}`}
              >
                <Icono className="hidden sm:block" width={15} height={15} />
                {texto}
              </a>
            </li>
          )
        })}
        <li className="shrink-0">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            title="Ver el sitio público (se abre en una pestaña nueva)"
            className={`${CLASE_PESTANA} ${CLASE_INACTIVA}`}
          >
            Ver sitio
            <IconoExterno className="hidden sm:block" width={13} height={13} />
            <span className="sr-only">(se abre en una pestaña nueva)</span>
          </a>
        </li>
      </ul>
    </nav>
  )
}

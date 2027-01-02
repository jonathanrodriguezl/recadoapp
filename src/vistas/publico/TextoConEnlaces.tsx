import { dividirEnlaces } from '@/modelos/enlaces'

/** Muestra texto plano convirtiendo en enlaces clicables las URLs que aparezcan dentro. */
export function TextoConEnlaces({ texto }: { texto: string }) {
  return (
    <>
      {dividirEnlaces(texto).map((parte, indice) =>
        parte.tipo === 'enlace' ? (
          <a
            key={indice}
            href={parte.href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium underline decoration-acento decoration-2 underline-offset-2 hover:bg-acento hover:text-sobre-acento hover:no-underline"
          >
            {parte.texto}
          </a>
        ) : (
          <span key={indice}>{parte.texto}</span>
        ),
      )}
    </>
  )
}

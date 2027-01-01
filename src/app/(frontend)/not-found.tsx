import Link from 'next/link'

export default function NoEncontrada() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-fondo px-5 text-center text-texto">
      <p className="text-xs uppercase tracking-widest text-tenue">Error 404</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">Esta página no existe</h1>
      <p className="mt-3 max-w-md text-tenue">
        Puede que el enlace haya cambiado o que la reflexión todavía no esté publicada.
      </p>
      <Link href="/" className="boton boton-primario mt-6 h-10 px-4 text-sm">
        Volver a la portada
      </Link>
    </div>
  )
}

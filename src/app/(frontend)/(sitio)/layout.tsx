import Link from 'next/link'
import type { ReactNode } from 'react'
import { FormularioSuscripcion } from '@/vistas/publico/FormularioSuscripcion'

export default function LayoutSitio({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-borde">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-5 py-4">
          <Link href="/" className="text-[15px] font-semibold tracking-tight">
            Reflexiones
          </Link>
          <FormularioSuscripcion compacto />
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10 md:py-14">{children}</main>

      <footer className="border-t border-borde">
        <div className="mx-auto flex max-w-3xl flex-col gap-4 px-5 py-8 sm:flex-row sm:items-start sm:justify-between">
          <p className="text-sm text-tenue">Una reflexión al día. Sin ruido.</p>
          <FormularioSuscripcion compacto />
        </div>
      </footer>
    </div>
  )
}

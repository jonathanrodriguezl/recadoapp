import config from '@payload-config'
import type { Metadata } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import { getPayload } from 'payload'
import type { ReactNode } from 'react'
import { ACENTO_POR_DEFECTO, colorSobreAcento, normalizarHex } from '@/modelos/color'
import { obtenerSitio } from '@/modelos/consulta'
import { urlSitioPublica } from '@/modelos/sitioUrl'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
})

// JRL: título, descripción, canonical, Open Graph, Twitter y RSS salen del global «sitio»
export async function generateMetadata(): Promise<Metadata> {
  try {
    const payload = await getPayload({ config })
    const sitio = await obtenerSitio(payload)
    const base = urlSitioPublica()
    return {
      metadataBase: new URL(base),
      title: {
        default: sitio.titulo,
        template: `%s · ${sitio.titulo}`,
      },
      description: sitio.bajada,
      applicationName: sitio.titulo,
      alternates: {
        canonical: '/',
        types: { 'application/rss+xml': '/feed.xml' },
      },
      openGraph: {
        type: 'website',
        siteName: sitio.titulo,
        title: sitio.titulo,
        description: sitio.bajada,
        url: '/',
        locale: 'es_ES',
      },
      twitter: {
        card: 'summary_large_image',
        title: sitio.titulo,
        description: sitio.bajada,
      },
    }
  } catch {
    return { title: 'Reflexiones' }
  }
}

// JRL: aplica el tema guardado antes del primer pintado; si no hay preferencia, sigue al sistema
const SCRIPT_TEMA = `(function(){try{var t=localStorage.getItem('tema');if(t==='oscuro'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}})()`

export default async function RootLayout({ children }: { children: ReactNode }) {
  // JRL: el color de acento sale del global «Título y portada» y pisa las variables CSS en toda la app
  let acento = ACENTO_POR_DEFECTO
  try {
    const payload = await getPayload({ config })
    const sitio = await obtenerSitio(payload)
    acento = normalizarHex(sitio.acento) ?? ACENTO_POR_DEFECTO
  } catch {
    // JRL: si la base no responde, queda el amarillo por defecto
  }
  const sobre = colorSobreAcento(acento)
  const estiloAcento = `:root,.dark{--acento:${acento};--sobre-acento:${sobre};}`

  return (
    <html
      lang="es"
      className={`${inter.variable} ${jetbrains.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
        <style dangerouslySetInnerHTML={{ __html: estiloAcento }} />
      </head>
      <body>{children}</body>
    </html>
  )
}

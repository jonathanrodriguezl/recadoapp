import config from '@payload-config'
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { obtenerPerfil, obtenerSitio } from '@/modelos/consulta'
import { aReflexion } from '@/vistas/escribir/tipos'
import { Editor } from '@/vistas/escribir/Editor'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Escribir',
  robots: { index: false, follow: false },
}

export default async function EscribirPage() {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })

  if (!user) redirect('/admin/login')

  const [{ docs }, perfil, sitio] = await Promise.all([
    payload.find({
      collection: 'reflections',
      draft: true,
      sort: '-updatedAt',
      limit: 200,
      depth: 0,
      overrideAccess: false,
      user,
    }),
    obtenerPerfil(payload),
    obtenerSitio(payload),
  ])

  const urlSitio = (
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'http://localhost:3000')
  ).replace(/\/+$/, '')

  return (
    <Editor
      iniciales={docs.map(aReflexion)}
      urlSitio={urlSitio}
      autorNombre={perfil.nombre}
      autorFoto={perfil.foto}
      sitioTitulo={sitio.titulo}
    />
  )
}

import config from '@payload-config'
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { remitenteNewsletter } from '@/controladores/campanas'
import { obtenerSitio } from '@/modelos/consulta'
import { PanelCampanas } from '@/vistas/campanas/PanelCampanas'
import { aCampana } from '@/vistas/campanas/tipos'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Campañas',
  robots: { index: false, follow: false },
}

export default async function CampanasPage() {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })

  if (!user) redirect('/admin/login')

  const [campanas, suscriptores, sitio] = await Promise.all([
    payload.find({
      collection: 'campaigns',
      sort: '-updatedAt',
      limit: 200,
      depth: 0,
      overrideAccess: false,
      user,
    }),
    payload.count({
      collection: 'subscribers',
      where: { active: { equals: true } },
      overrideAccess: false,
      user,
    }),
    obtenerSitio(payload),
  ])

  return (
    <PanelCampanas
      iniciales={campanas.docs.map(aCampana)}
      totalSuscriptores={suscriptores.totalDocs}
      nombreSitio={sitio.titulo}
      remitente={remitenteNewsletter()}
    />
  )
}

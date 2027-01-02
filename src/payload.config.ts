import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import { Campaigns } from './modelos/colecciones/Campaigns'
import { Eventos } from './modelos/colecciones/Eventos'
import { Reflections } from './modelos/colecciones/Reflections'
import { Subscribers } from './modelos/colecciones/Subscribers'
import { Users } from './modelos/colecciones/Users'
import { Visits } from './modelos/colecciones/Visits'
import { Perfil } from './modelos/globales/Perfil'
import { Sitio } from './modelos/globales/Sitio'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const urlSitio = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/+$/, '')

// JRL: aceptamos el dominio público (con y sin www), el alias de producción de Vercel y cada deploy (previews y ramas)
// para que el admin y sus POST no fallen con «You are not allowed to perform this action» al entrar por otra URL.
const urlSitioObj = (() => {
  try {
    return new URL(urlSitio)
  } catch {
    return null
  }
})()
const urlSitioWww =
  urlSitioObj && !urlSitioObj.hostname.startsWith('www.')
    ? `${urlSitioObj.protocol}//www.${urlSitioObj.hostname}`
    : ''
const origenesPermitidos = [
  urlSitio,
  urlSitioWww,
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
  process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : '',
  process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : '',
  // JRL: alias estables del proyecto en Vercel; VERCEL_PROJECT_PRODUCTION_URL solo trae el dominio propio
  'https://recadoapp.vercel.app',
  'https://recadoapp-jona-rodriguezs-projects.vercel.app',
]
  .map((url) => url.replace(/\/+$/, ''))
  .filter((url, i, lista) => url.length > 0 && lista.indexOf(url) === i)

// JRL: pg 9 interpreta sslmode=require como verify-full y falla con la cadena de certificados de Supabase.
// Quitamos sslmode de la URI y usamos TLS sin verificar el certificado (la conexión sigue cifrada).
function opcionesPool(uri: string) {
  if (!uri || /localhost|127\.0\.0\.1/.test(uri)) return { connectionString: uri, max: 5 }
  try {
    const url = new URL(uri)
    url.searchParams.delete('sslmode')
    return {
      connectionString: url.toString(),
      max: 5,
      ssl: { rejectUnauthorized: false },
    }
  } catch {
    return { connectionString: uri, max: 5 }
  }
}

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: '· Reflexiones',
    },
    components: {
      // JRL: el admin de Payload no trae los botones de IA; estos accesos llevan al editor /escribir
      beforeDashboard: ['/vistas/admin/BotonEditor#BotonEditor'],
      beforeNavLinks: ['/vistas/admin/BotonEditor#EnlaceEditor'],
    },
  },
  collections: [Users, Reflections, Subscribers, Visits, Eventos, Campaigns],
  globals: [Perfil, Sitio],
  editor: lexicalEditor(),
  // JRL: el playground de GraphQL no se expone en producción
  graphQL: { disablePlaygroundInProduction: true },
  secret: process.env.PAYLOAD_SECRET ?? '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    // JRL: Supabase exige SSL. La URI copiada del panel ya trae ?sslmode=require;
    // en Vercel usa el pooler (6543) y para migraciones la conexión directa o el session pooler (5432).
    pool: opcionesPool(process.env.DATABASE_URI ?? ''),
    // JRL: convive con holatickets-new en el mismo proyecto de Supabase, aislado en su propio schema.
    // El schema se crea con migraciones explícitas (push: false), nunca automáticamente desde desarrollo.
    schemaName: 'reflexiones',
    push: false,
  }),
  serverURL: urlSitio,
  cors: origenesPermitidos,
  csrf: origenesPermitidos,
})

import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import { Reflections } from './modelos/colecciones/Reflections'
import { Subscribers } from './modelos/colecciones/Subscribers'
import { Users } from './modelos/colecciones/Users'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const urlSitio = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/+$/, '')

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: '· Reflexiones',
    },
  },
  collections: [Users, Reflections, Subscribers],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET ?? '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    // JRL: Supabase exige SSL. La URI copiada del panel ya trae ?sslmode=require;
    // en Vercel usa el pooler (6543) y para migraciones la conexión directa o el session pooler (5432).
    pool: {
      connectionString: process.env.DATABASE_URI ?? '',
      max: 10,
    },
  }),
  serverURL: urlSitio,
  cors: [urlSitio],
  csrf: [urlSitio],
})

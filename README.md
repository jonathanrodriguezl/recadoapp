# Reflexiones

Plataforma minimalista de reflexiones diarias + newsletter, estilo Substack, con editor estilo Simplenote.
Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 + Payload CMS 3 (Postgres/Supabase) + Gemini + Resend + webhook social.
Pensada para correr 100 % en las capas gratuitas de Vercel y Supabase.

## Estructura

```
recadoapp/
├── .env.example
├── next.config.ts                 withPayload
├── postcss.config.mjs             Tailwind 4
├── src/
│   ├── payload.config.ts          config de Payload + Postgres (Supabase, schema `reflexiones`)
│   ├── payload-types.ts           generado por `npm run generate:types`
│   ├── migrations/                migraciones SQL de Payload (se aplican con `npm run migrate`)
│   ├── modelos/
│   │   ├── colecciones/
│   │   │   ├── Users.ts           auth estándar de Payload
│   │   │   ├── Reflections.ts     campos, versiones con drafts y hook de publicación
│   │   │   └── Subscribers.ts     email único + active
│   │   ├── ia.ts                  JSON Schema + prompt de pulido + validador
│   │   ├── publicacion.ts         newsletter (Resend) + webhook social
│   │   ├── correo.ts              plantilla HTML del correo
│   │   ├── markdown.ts            markdown → HTML seguro y extractos
│   │   ├── slug.ts                slug único desde el título
│   │   ├── consulta.ts            lecturas públicas (solo publicadas)
│   │   └── fecha.ts
│   ├── controladores/
│   │   ├── pulir.ts               llamada a Gemini (Interactions API + Structured Outputs)
│   │   └── suscribir.ts           alta idempotente de suscriptores
│   ├── vistas/
│   │   ├── escribir/              Editor.tsx, PanelIA.tsx, Iconos.tsx, tipos.ts
│   │   └── publico/               FormularioSuscripcion.tsx
│   └── app/
│       ├── (frontend)/
│       │   ├── layout.tsx         fuentes, tema claro/oscuro, globals.css
│       │   ├── globals.css        tokens de color + estilos .markdown
│       │   ├── escribir/page.tsx  ruta protegida (redirige a /admin/login)
│       │   └── (sitio)/
│       │       ├── layout.tsx     encabezado y pie con formulario de suscripción
│       │       ├── page.tsx       portada cronológica
│       │       └── reflexion/[slug]/page.tsx
│       ├── (payload)/             admin, REST (/api/...) y GraphQL de Payload
│       └── api/
│           ├── ai/polish/route.ts POST /api/ai/polish (solo autenticado)
│           └── subscribe/route.ts POST /api/subscribe
└── tests/modelos.test.ts
```

## Puesta en marcha

1. Instala dependencias: `npm install` (Payload 3.97 pide Node 24 LTS actualizado; en Vercel usa Node 24.x).
2. Copia `.env.example` a `.env` y completa las variables.
3. Base de datos: `recadoapp` usa el proyecto Supabase `holatickets-new` (`fwkethmejvoiyyjlwvfi`, us-east-1) con un rol propio `recadoapp` y el schema `reflexiones` (`schemaName: 'reflexiones'`, `push: false`). No comparte tablas con `public` de holatickets.
   - Runtime (Vercel y `.env` local): `postgresql://recadoapp.fwkethmejvoiyyjlwvfi:CLAVE@aws-0-us-east-1.pooler.supabase.com:5432/postgres?sslmode=require` (session pooler). Para producción en Vercel se puede usar el transaction pooler en el puerto 6543.
   - `payload.config.ts` quita `sslmode` y usa TLS sin verificar el certificado porque pg 9 interpreta `require` como `verify-full`.
   - El esquema se cambia solo con migraciones: `npm run migrate` (en `src/migrations/`). `push` automático está desactivado para no tocar la base desde desarrollo.
4. Crea el esquema con `npm run migrate` (la migración inicial ya está en `src/migrations/`).
5. `npm run dev` y abre `http://localhost:3000/admin/create-first-user` para crear tu usuario.
6. Entra a `http://localhost:3000/escribir`.

## Variables de entorno

| Variable | Uso |
|---|---|
| `DATABASE_URI` | Postgres de Supabase (runtime: pooler 6543 + `sslmode=require`; migraciones: directa/session pooler 5432) |
| `PAYLOAD_SECRET` | Secreto de Payload (`openssl rand -base64 32`) |
| `NEXT_PUBLIC_SITE_URL` | URL pública del sitio; se usa en enlaces de correo, webhook y CORS/CSRF de Payload |
| `GEMINI_API_KEY` | Solo servidor |
| `GEMINI_MODEL` | Por defecto `gemini-3.8-flash` (el mismo que usa pidelowa). `gemini-2.5-flash` devuelve 404 en cuentas nuevas |
| `RESEND_API_KEY` | Envío de la newsletter |
| `NEWSLETTER_FROM` | Remitente verificado en Resend (en pruebas: `onboarding@resend.dev`) |
| `SOCIAL_WEBHOOK_URL` | Webhook de Make.com / n8n (si falta, se omite el envío) |

## Flujos

- **Editor `/escribir`**: autoguardado con debounce de 2 s como borrador (`PATCH /api/reflections/:id?draft=true`), búsqueda instantánea, panel lateral antes/después.
- **Pulir con IA**: `POST /api/ai/polish` con Structured Outputs devuelve `{ polished, socialCopies: { linkedin, x_twitter, instagram_facebook, threads } }`.
- **Aprobar cambios**: reemplaza el texto, guarda los copys en el borrador y los deja listos para publicar.
- **Aprobar y Publicar**: guarda con `status: 'published'` y `_status: 'published'`; el hook `afterChange` solo se dispara en la transición real `draft → published`.
- **Al publicar**: envía el correo por Resend a los suscriptores con `active: true` y hace `POST` a `SOCIAL_WEBHOOK_URL` con:

```json
{
  "title": "Título",
  "content": "Markdown original",
  "url": "https://tudominio.com/reflexion/slug",
  "socialCopies": {
    "linkedin": "…",
    "x_twitter": "…",
    "instagram_facebook": "…",
    "threads": "…"
  }
}
```

## Comandos

- `npm run dev` · `npm run build` · `npm run start`
- `npm run typecheck` · `npm run lint` · `npm test`
- `npm run generate:types` · `npm run generate:importmap`
- `npm run migrate:create` · `npm run migrate`

## Límites gratuitos y pendientes

- Resend gratuito: 100 correos/día y 3 000/mes; Supabase gratuito: 500 MB y pausa por inactividad; Vercel Hobby: funciones con límite de tiempo (el hook de publicación espera los envíos, con tandas de 10).
- Pendientes sugeridos: enlace de baja en la newsletter, rate limit en `/api/subscribe` y `/api/ai/polish`, y botón para reenviar una reflexión ya publicada (hoy el hook solo dispara en `draft → published`, tal como se pidió).

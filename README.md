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
│   │   │   ├── Subscribers.ts     email único + active + origen (source/sourceSlug)
│   │   │   ├── Visits.ts          clics y visitas por red (tracking propio)
│   │   │   ├── Eventos.ts         próximos eventos del panel izquierdo
│   │   │   └── Campaigns.ts       campañas de correo masivo (estado y contadores)
│   │   ├── globales/Perfil.ts     foto, nombre, frase, bio y enlace del autor
│   │   ├── globales/Sitio.ts      título del sitio y bajada configurables
│   │   ├── origen.ts              redes, orígenes y deducción por referrer
│   │   ├── compartir.ts           enlaces /r/{slug}/{red} y UTM
│   │   ├── estadoCampana.ts       estados de una campaña y cuáles se pueden enviar
│   │   ├── estadisticas.ts        agregados por red y por reflexión
│   │   ├── ia.ts                  JSON Schema + prompt de pulido + validador
│   │   ├── publicacion.ts         newsletter (Resend) + webhook social
│   │   ├── correo.ts              plantillas HTML del correo (newsletter y campaña)
│   │   ├── markdown.ts            markdown → HTML seguro y extractos
│   │   ├── slug.ts                slug único desde el título
│   │   ├── consulta.ts            lecturas públicas (solo publicadas)
│   │   └── fecha.ts
│   ├── controladores/
│   │   ├── pulir.ts               llamada a Gemini (Interactions API + Structured Outputs)
│   │   ├── suscribir.ts           alta idempotente de suscriptores
│   │   └── campanas.ts            envío de campañas por tandas (Resend batch) y sus errores
│   ├── vistas/
│   │   ├── escribir/              Editor.tsx, PanelIA.tsx, PanelCompartir.tsx, Iconos.tsx, tipos.ts
│   │   ├── campanas/              PanelCampanas.tsx, tipos.ts
│   │   ├── publico/               FormularioSuscripcion.tsx, RegistrarVisita.tsx
│   │   ├── navegacion/            NavegacionPrincipal.tsx (Panel · Escribir · Estadísticas · Campañas · Ver sitio), AlternarTema.tsx
│   │   └── admin/                 BotonEditor.tsx (accesos a /escribir, /estadisticas y /campanas desde el admin), FotoPerfil.tsx (subida optimizada)
│   └── app/
│       ├── (frontend)/
│       │   ├── layout.tsx         fuentes, tema claro/oscuro, globals.css
│       │   ├── globals.css        tokens de color + estilos .markdown
│       │   ├── escribir/page.tsx  ruta protegida (redirige a /admin/login)
│       │   ├── estadisticas/page.tsx  visitas, clics y suscriptores por red (protegida)
│       │   ├── campanas/page.tsx  campañas de correo masivo (protegida)
│       │   └── (sitio)/
│       │       ├── layout.tsx     encabezado y pie con formulario de suscripción
│       │       ├── page.tsx       portada cronológica
│       │       └── reflexion/[slug]/page.tsx
│       ├── (payload)/             admin, REST (/api/...) y GraphQL de Payload
│       ├── r/[slug]/[red]/route.ts  enlace de compartir: registra clic, cookie y redirige con UTM
│       └── api/
│           ├── ai/polish/route.ts POST /api/ai/polish (solo autenticado)
│           ├── campaigns/send/route.ts POST /api/campaigns/send { id } (solo autenticado; maxDuration 300)
│           ├── subscribe/route.ts POST /api/subscribe (atribuye origen por cookie)
│           └── track/route.ts     POST /api/track (visita de página, una por sesión)
└── tests/
    ├── modelos.test.ts
    └── campanas.test.ts          plantilla de campaña, tandas, errores previos y reintentos de Resend (sin red)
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
| `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` | Guardar el audio generado en Supabase Storage (bucket público `recadoapp`) |
| `ELEVENLABS_API_KEY` y `ELEVENLABS_VOICE_ID` | Voz clonada para el audio del kit (opcional; sin ellas el panel muestra un aviso claro) |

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

- **Compartir con seguimiento**: en el editor, «Compartir» (se abre solo al publicar y, en escritorio, al abrir una reflexión ya publicada; además cada publicada tiene su botón de compartir en la lista lateral) deja elegir red (LinkedIn, X, Instagram, Facebook, Threads), ver el copy y el enlace medido `https://recadoapp.vercel.app/r/{slug}/{red}`, y copiar «texto + enlace» o solo el enlace. Ese enlace registra el clic en `visits`, deja la cookie `recado_origen` (30 días) y redirige a `/reflexion/{slug}?utm_source={red}&utm_medium=social&utm_campaign={slug}`.
- **Tracking propio** (sin cookies de terceros): `RegistrarVisita` registra una visita por sesión vía `POST /api/track`; el origen sale de `utm_source`, de la cookie de primer toque o del referrer. Al suscribirse, `/api/subscribe` guarda `source` y `sourceSlug` del suscriptor.
- **Título y portada**: `/admin/globals/sitio` permite cambiar el título del sitio (cabecera, portada, pie y pestañas del navegador, con el artículo como «Título · Nombre»), la bajada y el **color de acento** (presets, selector nativo o hex; se aplica a toda la página y al admin con texto oscuro o blanco según contraste, vía variables CSS `--acento`/`--sobre-acento`). Por defecto: «Reflexiones» y amarillo `#facc15`.
- **Editor con IA en el admin**: al editar una reflexión en `/admin/collections/reflections/...`, debajo del campo de contenido aparece «Editor con IA» → «Pulir con IA» abre la propuesta (antes/después + 4 copys) y «Aprobar cambios» completa el contenido y los copys en el formulario; después se guarda o publica con los botones de Payload. No hace falta entrar a `/escribir`.
- **Panel del autor**: el sitio público muestra a la izquierda en escritorio (y debajo del contenido en móvil) una tarjeta moderna del autor (barra y anillo de acento, avatar, nombre, frase, bio y botón «Conocer más») y los próximos eventos como tarjetas con contador y hover en acento. Se editan en `/admin/globals/perfil` y `/admin/collections/eventos`; la foto se sube desde el admin, se optimiza a 512 px en el navegador y se guarda en la base (campo con máximo de 500 000 caracteres; también acepta una URL https). Los eventos muestran solo los activos con fecha futura, ordenados por fecha.
- **Compartir en la página pública**: cada artículo muestra botones para lectores (LinkedIn, X, Facebook, Threads vía `/r/{slug}/{red}`, «Copiar para Instagram» y «Copiar enlace»). En el editor, una barra fija «Compartir» aparece cuando la publicación está publicada y copia texto + enlace por red en un clic; en el admin de Payload, debajo de cada texto de «Copys para redes» aparece su enlace medido y los botones «Copiar texto + enlace» y «Copiar enlace» (LinkedIn, X, Instagram y Facebook —dos enlaces para el mismo texto— y Threads); funciona aunque haya un borrador más nuevo sin publicar, usando el slug de la versión publicada.
- **SEO**: `metadataBase`, canonical, Open Graph/Twitter con imagen OG propia por artículo (`opengraph-image`), `sitemap.xml`, `robots.txt`, feed RSS en `/feed.xml`, JSON-LD (WebSite, Person, Article, BreadcrumbList), navegación anterior/siguiente, 404 propio. Cabeceras de seguridad y cookie de sesión `Secure` en producción; playground GraphQL desactivado en producción.
- **Imagen para redes** (en «Compartir» → «Imagen para redes» y también en la edición de reflexiones del admin, debajo de «Editor con IA»): tarjeta PNG editorial generada en el navegador con título, resumen de IA (campo `resumen` de la reflexión; si falta usa un extracto), autor del perfil y dominio principal. Fondo elegible (negro, blanco o amarillo). Formatos: WhatsApp Estado 1080×1920, Instagram/Threads 1080×1350, Instagram cuadrado 1080×1080, Facebook 1200×630 y X 1600×900; vista previa y «Descargar PNG». «Pulir con IA» ahora devuelve también el `resumen` corto.
- **Acento amarillo**: token `--acento` (`#facc15`) en `globals.css` y en los estilos del admin; botones primarios, hover de outline/ghost, pestaña activa, selección de texto, enlaces del markdown, tarjetas de estadísticas, avatar del autor y botón del correo usan el acento.
- **Una idea → todo** (botón «Multiplicar» en `/escribir`): `/api/ai/kit` devuelve con Gemini un guion de reel, 5 slides de carrusel (editables y descargables en PNG 1080×1350), hilo de X, mensaje de WhatsApp (copiar o con enlace) y se guarda en el campo `kit` de la reflexión. Audio con ElevenLabs (`/api/ai/audio` + Supabase Storage bucket `recadoapp`; requiere `ELEVENLABS_API_KEY` y `ELEVENLABS_VOICE_ID`) y clip vertical de 20 s generado en el navegador (Canvas + MediaRecorder).
- **Perfil y admin**: enlaces clicables dentro de la frase y la bio del perfil; campo «Texto del enlace de perfil». En el admin la colección se llama «Escribir», tiene iconos flat en el menú, barra Markdown manual sobre el campo Contenido, barra de formato Markdown en `/escribir`, modo enfoque (botón en la cabecera; sale con Esc) y textos de la imagen para redes editables (título, resumen, autor) con «Restaurar».
- **Navegación**: el editor, las estadísticas y las campañas comparten pestañas superiores (Panel · Escribir · Estadísticas · Campañas · Ver sitio) con la sección activa marcada; el admin de Payload suma accesos a Editor con IA, Estadísticas, Campañas de correo y Ver sitio.
- **Estadísticas**: `/estadisticas` (protegida, mismo login que `/escribir`) muestra visitas, clics y suscriptores activos por red y por reflexión. En el admin de Payload hay un botón «Abrir editor con IA» y un acceso «Editor con IA» en la navegación que llevan a `/escribir`.
- **Campañas de correo** (`/campanas`, protegida): correo masivo a todos los suscriptores con `active: true`, independiente de las publicaciones. Se escribe en Markdown con vista previa y autoguardado de 1,5 s como borrador (`POST`/`PATCH /api/campaigns`). «Enviar a N suscriptores» pide confirmación en dos clics y llama a `POST /api/campaigns/send { id }`, que corre `enviarCampana`:
  - Antes de enviar verifica campaña, estado (`borrador` u `error`; nunca `enviando` ni `enviada`), `RESEND_API_KEY`, asunto y contenido, y que haya destinatarios. Si algo falta, responde 400/404/409 y la campaña queda como estaba.
  - Envía con `resend.batch.send` en tandas de 100 correos (un pedido por tanda, con clave de idempotencia para no duplicar en reintentos), remitente `NEWSLETTER_FROM`, HTML de `plantillaCampana` y texto plano. Los contadores (`totalDestinatarios`, `totalEnviados`, `totalFallidos`) se guardan por tanda; al terminar queda `enviada` con `enviadaAt`, o `error` con `errorEnvio` y los contadores reales si Resend rechazó correos o se quedó sin tiempo (se detiene a los 4 minutos para guardar el estado dentro de los 300 s de la función).
  - Reintenta solo límites de frecuencia (429) y errores 5xx, hasta 3 veces por tanda; la cuota agotada, la clave inválida o el remitente sin verificar detienen el envío con un mensaje en español.

## Comandos

- `npm run dev` · `npm run build` · `npm run start`
- `npm run typecheck` · `npm run lint` · `npm test`
- `npm run generate:types` · `npm run generate:importmap`
- `npm run migrate:create` · `npm run migrate`

## Límites gratuitos y pendientes

- Resend gratuito: 100 correos/día y 3 000/mes; Supabase gratuito: 500 MB y pausa por inactividad; Vercel Hobby: funciones con límite de tiempo (el hook de publicación espera los envíos, con tandas de 10). Las campañas usan tandas de 100 (máximo de la API por lotes de Resend, que cuenta cada tanda como un pedido frente al límite de 10 pedidos/segundo por equipo) y `maxDuration = 300`, que en Vercel requiere un plan de pago; con la cuota gratuita se detienen al llegar a los 100 correos del día.
- Pendientes sugeridos: enlace de baja en la newsletter, rate limit en `/api/subscribe` y `/api/ai/polish`, botón para reenviar una reflexión ya publicada (hoy el hook solo dispara en `draft → published`, tal como se pidió) y control por destinatario de las campañas (hoy un reintento de una campaña con errores vuelve a enviar a todos los activos).

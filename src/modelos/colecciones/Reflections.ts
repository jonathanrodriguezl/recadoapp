import { revalidatePath } from 'next/cache'
import type {
  CollectionAfterChangeHook,
  CollectionBeforeChangeHook,
  CollectionBeforeValidateHook,
  CollectionConfig,
} from 'payload'
import { notificarPublicacion, type ReflexionPublicada } from '../publicacion'
import { crearSlugUnico } from '../slug'

interface DocumentoReflexion extends ReflexionPublicada {
  status?: 'draft' | 'published' | null
  _status?: 'draft' | 'published' | null
}

/** Autogenera el slug desde el título (en borradores sin título no exige slug todavía). */
const generarSlug: CollectionBeforeValidateHook = async ({ data, operation, originalDoc, req }) => {
  if (!data) return data
  const datos = data as Record<string, unknown>
  const titulo = typeof datos.title === 'string' ? datos.title.trim() : ''
  const tituloAnterior = typeof originalDoc?.title === 'string' ? originalDoc.title.trim() : ''
  const tituloCambio = operation === 'create' || titulo !== tituloAnterior

  if (titulo && (!datos.slug || tituloCambio)) {
    datos.slug = await crearSlugUnico(req.payload, titulo, originalDoc?.id)
  }

  return datos
}

/** Mantiene sincronizados el estado propio (status) con el estado interno de borradores (_status) de Payload. */
const ajustarPublicacion: CollectionBeforeChangeHook = ({ data }) => {
  const datos = data as Record<string, unknown>

  if (datos._status === 'published') {
    // JRL: publicar desde el admin de Payload o desde /escribir siempre deja status = published
    datos.status = 'published'
    if (!datos.publishedAt) datos.publishedAt = new Date().toISOString()
  } else if (datos.status === 'published' && !datos.publishedAt) {
    datos.publishedAt = new Date().toISOString()
  }

  return datos
}

/**
 * Se ejecuta solo en la transición real draft → published del campo status.
 * Un autoguardado (draft) nunca dispara envíos; editar o republicar una ya publicada tampoco
 * (el borrador de una publicada conserva status: 'published', así que no hay transición).
 */
const publicarSiCorresponde: CollectionAfterChangeHook = async ({
  doc,
  previousDoc,
  req,
}) => {
  const actual = doc as unknown as DocumentoReflexion
  const anterior = previousDoc as unknown as DocumentoReflexion | undefined

  const recienPublicada =
    actual._status === 'published' &&
    actual.status === 'published' &&
    anterior?.status !== 'published'

  if (!recienPublicada) return doc

  try {
    revalidatePath('/')
    if (actual.slug) revalidatePath(`/reflexion/${actual.slug}`)
  } catch {
    // JRL: fuera de una petición de Next (por ejemplo, un script de Payload) no hay caché que revalidar
  }

  await notificarPublicacion(req.payload, actual)
  return doc
}

export const Reflections: CollectionConfig = {
  slug: 'reflections',
  // JRL: en el menú del admin se llama «Escribir»; dentro del formulario sigue siendo «Reflexión»
  labels: { singular: 'Reflexión', plural: 'Escribir' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'status', 'publishedAt', 'updatedAt'],
    group: 'Contenido',
  },
  access: {
    // JRL: el público solo lee lo publicado; el borrador (incluido el autoguardado) es solo para el editor autenticado
    read: ({ req: { user } }) => (user ? true : { _status: { equals: 'published' } }),
    create: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => Boolean(user),
  },
  versions: {
    drafts: {
      autosave: true,
    },
    maxPerDoc: 50,
  },
  hooks: {
    beforeValidate: [generarSlug],
    beforeChange: [ajustarPublicacion],
    afterChange: [publicarSiCorresponde],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      label: 'Título',
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      label: 'Slug',
      unique: true,
      index: true,
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Se genera solo a partir del título.',
      },
    },
    {
      name: 'barraMarkdown',
      type: 'ui',
      admin: {
        components: {
          // JRL: barra de formato Markdown manual sobre el campo de contenido
          Field: '/vistas/admin/BarraMarkdownEnAdmin#BarraMarkdownEnAdmin',
        },
      },
    },
    {
      name: 'content',
      type: 'textarea',
      label: 'Contenido (Markdown)',
      required: true,
      admin: {
        rows: 20,
      },
    },
    {
      name: 'resumen',
      type: 'textarea',
      label: 'Resumen para redes (IA)',
      admin: {
        rows: 3,
        description:
          'Lo genera «Pulir con IA». Se usa en la imagen para redes; si está vacío se usa un extracto del contenido.',
      },
    },
    {
      name: 'editorIA',
      type: 'ui',
      label: 'Editor con IA',
      admin: {
        components: {
          // JRL: botón «Pulir con IA» integrado justo debajo de donde se escribe la reflexión
          Field: '/vistas/admin/EditorIAEnAdmin#EditorIAEnAdmin',
        },
      },
    },
    {
      name: 'imagenRedes',
      type: 'ui',
      label: 'Imagen para redes',
      admin: {
        components: {
          // JRL: generador de la tarjeta PNG para redes, integrado en la edición del admin
          Field: '/vistas/admin/ImagenRedesEnAdmin#ImagenRedesEnAdmin',
        },
      },
    },
    {
      name: 'socialCopies',
      type: 'group',
      label: 'Copys para redes',
      admin: {
        description: 'Se rellenan con «Pulir con IA» → «Aprobar cambios» o se editan a mano. Debajo de cada texto está su enlace medido y el botón para copiar.' ,
      },
      fields: [
        { name: 'linkedin', type: 'textarea', label: 'LinkedIn', admin: { rows: 5 } },
        {
          name: 'compartirLinkedin',
          type: 'ui',
          admin: {
            components: {
              // JRL: enlace medido y botones de copiar debajo del texto de LinkedIn
              Field: {
                path: '/vistas/admin/CompartirEnAdmin#CompartirCampoEnAdmin',
                clientProps: { redes: ['linkedin'] },
              },
            },
          },
        },
        { name: 'x_twitter', type: 'textarea', label: 'X / Twitter', admin: { rows: 5 } },
        {
          name: 'compartirX',
          type: 'ui',
          admin: {
            components: {
              Field: {
                path: '/vistas/admin/CompartirEnAdmin#CompartirCampoEnAdmin',
                clientProps: { redes: ['x'] },
              },
            },
          },
        },
        {
          name: 'instagram_facebook',
          type: 'textarea',
          label: 'Instagram / Facebook',
          admin: { rows: 5 },
        },
        {
          name: 'compartirInstagramFacebook',
          type: 'ui',
          admin: {
            components: {
              // JRL: mismo texto para Instagram y Facebook, con el enlace propio de cada red
              Field: {
                path: '/vistas/admin/CompartirEnAdmin#CompartirCampoEnAdmin',
                clientProps: { redes: ['instagram', 'facebook'] },
              },
            },
          },
        },
        { name: 'threads', type: 'textarea', label: 'Threads', admin: { rows: 5 } },
        {
          name: 'compartirThreads',
          type: 'ui',
          admin: {
            components: {
              Field: {
                path: '/vistas/admin/CompartirEnAdmin#CompartirCampoEnAdmin',
                clientProps: { redes: ['threads'] },
              },
            },
          },
        },
      ],
    },
    {
      name: 'kit',
      type: 'json',
      label: 'Kit para redes',
      admin: {
        hidden: true,
        description: 'Contenido de «Multiplicar»: reel, carrusel, hilo de X, WhatsApp y audio.',
      },
    },
    {
      name: 'status',
      type: 'select',
      label: 'Estado',
      required: true,
      defaultValue: 'draft',
      index: true,
      options: [
        { label: 'Borrador', value: 'draft' },
        { label: 'Publicada', value: 'published' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'publishedAt',
      type: 'date',
      label: 'Fecha de publicación',
      admin: {
        position: 'sidebar',
        date: {
          pickerAppearance: 'dayAndTime',
        },
      },
    },
  ],
}

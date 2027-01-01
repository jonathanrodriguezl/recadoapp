import { APIError, type CollectionBeforeDeleteHook, type CollectionConfig } from 'payload'
import { OPCIONES_ESTADO } from '../estadoCampana'

/** No se borra una campaña mientras se está enviando: el envío actualizaría un documento que ya no existe. */
const bloquearBorradoEnEnvio: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const { docs } = await req.payload.find({
    collection: 'campaigns',
    where: { id: { equals: id }, estado: { equals: 'enviando' } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  if (docs.length > 0) {
    throw new APIError('La campaña se está enviando; esperá a que termine para borrarla.', 409)
  }
}

export const Campaigns: CollectionConfig = {
  slug: 'campaigns',
  labels: { singular: 'Campaña', plural: 'Campañas' },
  admin: {
    useAsTitle: 'asunto',
    defaultColumns: ['asunto', 'estado', 'enviadaAt', 'totalEnviados', 'totalDestinatarios'],
    group: 'Newsletter',
    description:
      'Envíos masivos a todos los suscriptores activos. Se escriben y se envían desde /campanas; los contadores los actualiza el envío.',
  },
  access: {
    // JRL: solo el editor autenticado; el envío por lotes escribe con la API local
    create: ({ req: { user } }) => Boolean(user),
    read: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => Boolean(user),
  },
  hooks: {
    beforeDelete: [bloquearBorradoEnEnvio],
  },
  fields: [
    {
      name: 'asunto',
      type: 'text',
      label: 'Asunto',
      required: true,
    },
    {
      name: 'contenido',
      type: 'textarea',
      label: 'Contenido (Markdown)',
      required: true,
      admin: { rows: 20 },
    },
    {
      name: 'estado',
      type: 'select',
      label: 'Estado',
      required: true,
      defaultValue: 'borrador',
      index: true,
      options: OPCIONES_ESTADO,
      admin: { position: 'sidebar' },
    },
    {
      name: 'enviadaAt',
      type: 'date',
      label: 'Fecha de envío',
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime' },
      },
    },
    {
      name: 'totalDestinatarios',
      type: 'number',
      label: 'Destinatarios',
      defaultValue: 0,
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'totalEnviados',
      type: 'number',
      label: 'Enviados',
      defaultValue: 0,
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'totalFallidos',
      type: 'number',
      label: 'Fallidos',
      defaultValue: 0,
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'errorEnvio',
      type: 'text',
      label: 'Error de envío',
      admin: { position: 'sidebar', readOnly: true },
    },
  ],
}

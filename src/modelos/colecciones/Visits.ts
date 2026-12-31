import type { CollectionConfig } from 'payload'
import { OPCIONES_ORIGEN } from '../origen'

export const Visits: CollectionConfig = {
  slug: 'visits',
  labels: { singular: 'Visita', plural: 'Visitas' },
  admin: {
    useAsTitle: 'slug',
    defaultColumns: ['tipo', 'red', 'slug', 'createdAt'],
    group: 'Estadísticas',
  },
  access: {
    // JRL: solo el editor autenticado lee o administra; las rutas de tracking escriben con la API local
    create: ({ req: { user } }) => Boolean(user),
    read: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    {
      name: 'tipo',
      type: 'select',
      label: 'Tipo',
      required: true,
      defaultValue: 'pagina',
      index: true,
      options: [
        { label: 'Visita de página', value: 'pagina' },
        { label: 'Clic de enlace compartido', value: 'clic' },
      ],
    },
    {
      name: 'red',
      type: 'select',
      label: 'Origen',
      required: true,
      defaultValue: 'directo',
      index: true,
      options: OPCIONES_ORIGEN,
    },
    {
      name: 'slug',
      type: 'text',
      label: 'Reflexión (slug)',
      required: true,
      index: true,
    },
    {
      name: 'referrer',
      type: 'text',
      label: 'Referrer',
    },
  ],
}

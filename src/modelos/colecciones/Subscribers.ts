import type { CollectionConfig } from 'payload'
import { OPCIONES_ORIGEN } from '../origen'

export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  labels: { singular: 'Suscriptor', plural: 'Suscriptores' },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'active', 'createdAt'],
    group: 'Newsletter',
  },
  access: {
    // JRL: la suscripción pública entra por /api/subscribe con la API local; el REST directo queda solo para el editor
    create: ({ req: { user } }) => Boolean(user),
    read: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    {
      name: 'email',
      type: 'email',
      label: 'Correo',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'active',
      type: 'checkbox',
      label: 'Activo',
      defaultValue: true,
      index: true,
    },
    {
      name: 'source',
      type: 'select',
      label: 'Origen',
      defaultValue: 'directo',
      index: true,
      options: OPCIONES_ORIGEN,
      admin: { position: 'sidebar' },
    },
    {
      name: 'sourceSlug',
      type: 'text',
      label: 'Reflexión de origen (slug)',
      admin: { position: 'sidebar' },
    },
  ],
}

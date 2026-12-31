import type { CollectionConfig } from 'payload'

export const Eventos: CollectionConfig = {
  slug: 'eventos',
  labels: { singular: 'Evento', plural: 'Eventos' },
  admin: {
    useAsTitle: 'titulo',
    defaultColumns: ['titulo', 'fecha', 'lugar', 'activo'],
    group: 'Contenido',
    description: 'Los eventos con fecha futura y «Visible en el sitio» aparecen en el panel izquierdo.',
  },
  access: {
    // JRL: el público solo ve eventos activos; el editor autenticado ve y administra todos
    read: ({ req: { user } }) => (user ? true : { activo: { equals: true } }),
    create: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    {
      name: 'titulo',
      type: 'text',
      label: 'Título',
      required: true,
    },
    {
      name: 'descripcion',
      type: 'textarea',
      label: 'Descripción',
      admin: { rows: 3 },
    },
    {
      name: 'fecha',
      type: 'date',
      label: 'Fecha y hora',
      required: true,
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
      },
    },
    {
      name: 'lugar',
      type: 'text',
      label: 'Lugar',
      admin: { description: 'Ciudad, Zoom, Meet, etc.' },
    },
    {
      name: 'enlace',
      type: 'text',
      label: 'Enlace de inscripción (opcional)',
      admin: { description: 'URL completa que empiece con https://.' },
    },
    {
      name: 'activo',
      type: 'checkbox',
      label: 'Visible en el sitio',
      defaultValue: true,
      index: true,
    },
  ],
}

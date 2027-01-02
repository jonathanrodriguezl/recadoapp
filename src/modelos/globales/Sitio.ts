import type { GlobalConfig } from 'payload'
import { ACENTO_POR_DEFECTO } from '../color'

export const TITULO_POR_DEFECTO = 'Reflexiones'
export const BAJADA_POR_DEFECTO =
  'Una idea al día, escrita sin prisa. Déjame tu correo y te llega directo.'

/** Nombre del sitio (titular) y bajada: cabecera, portada, pie y metadatos. */
export const Sitio: GlobalConfig = {
  slug: 'sitio',
  label: 'Título y portada',
  admin: {
    group: 'Contenido',
    description:
      'Nombre del sitio (titular) y bajada que aparecen en la cabecera, la portada, el pie y las pestañas del navegador.',
  },
  access: {
    read: () => true,
    update: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    {
      name: 'titulo',
      type: 'text',
      label: 'Título del sitio',
      required: true,
      defaultValue: TITULO_POR_DEFECTO,
      admin: {
        description:
          'El nombre que quieras: aparece en la cabecera, la portada y el título de las pestañas.',
      },
    },
    {
      name: 'bajada',
      type: 'textarea',
      label: 'Bajada / descripción corta',
      defaultValue: BAJADA_POR_DEFECTO,
      admin: {
        rows: 2,
        description:
          'Frase que acompaña el título en la portada, el pie y la descripción para buscadores.',
      },
    },
    {
      name: 'acento',
      type: 'text',
      label: 'Color de acento',
      defaultValue: ACENTO_POR_DEFECTO,
      admin: {
        description:
          'Color de botones, enlaces, pestaña activa y detalles en toda la página (y en el admin). Por defecto amarillo #facc15.',
        components: {
          Field: '/vistas/admin/ColorAcento#ColorAcento',
        },
      },
    },
  ],
}

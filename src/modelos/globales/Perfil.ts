import type { GlobalConfig } from 'payload'

/** Perfil público del autor: se muestra en el panel izquierdo del sitio. */
export const Perfil: GlobalConfig = {
  slug: 'perfil',
  label: 'Perfil del autor',
  admin: {
    group: 'Contenido',
    description: 'Foto, nombre y perfil que aparecen en el panel izquierdo del sitio público.',
  },
  access: {
    read: () => true,
    update: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    {
      name: 'nombre',
      type: 'text',
      label: 'Nombre',
      required: true,
      defaultValue: 'Reflexiones',
    },
    {
      name: 'frase',
      type: 'text',
      label: 'Frase corta',
      admin: { description: 'Una línea debajo del nombre (por ejemplo, a qué te dedicas).' },
    },
    {
      name: 'bio',
      type: 'textarea',
      label: 'Perfil / biografía',
      admin: { rows: 4 },
    },
    {
      name: 'foto',
      type: 'text',
      label: 'Foto',
      // JRL: Payload limita los text a 40 000 caracteres por defecto y una foto optimizada en data URL lo supera
      maxLength: 500_000,
      admin: {
        description:
          'Sube una imagen (se optimiza sola a 512 px y se guarda en la base) o pega una URL https. Los enlaces que escribas en la frase y la bio se vuelven clicables.',
        // JRL: componente propio para subir/optimizar la foto sin configurar almacenamiento externo
        components: {
          Field: '/vistas/admin/FotoPerfil#FotoPerfil',
        },
      },
    },
    {
      name: 'enlace',
      type: 'text',
      label: 'Enlace del perfil (opcional)',
      admin: { description: 'URL completa que empiece con https:// (por ejemplo, tu sitio o LinkedIn).' },
    },
    {
      name: 'textoEnlace',
      type: 'text',
      label: 'Texto del enlace de perfil',
      defaultValue: 'Conocer más',
      admin: {
        description: 'Texto que se muestra en el botón del enlace (por ejemplo «Conocer más» o «Mi Instagram»).',
      },
    },
  ],
}

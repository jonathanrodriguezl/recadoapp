import type { Payload, Where } from 'payload'

/** Convierte un título en slug: sin tildes, minúsculas, guiones, máximo 80 caracteres. */
export function slugificar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '')
}

/** Devuelve un slug libre para la colección de reflexiones; si el título ya existe agrega -2, -3... */
export async function crearSlugUnico(
  payload: Payload,
  titulo: string,
  idActual?: string | number,
): Promise<string> {
  const base = slugificar(titulo) || 'reflexion'

  for (let n = 1; n <= 50; n++) {
    const candidato = n === 1 ? base : `${base}-${n}`
    const where: Where = { slug: { equals: candidato } }
    if (idActual !== undefined) where.id = { not_equals: idActual }

    const { totalDocs } = await payload.count({
      collection: 'reflections',
      where,
      overrideAccess: true,
    })

    if (totalDocs === 0) return candidato
  }

  return `${base}-${Date.now().toString(36)}`
}

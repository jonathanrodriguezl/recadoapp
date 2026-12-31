import type { Payload } from 'payload'

/** Normaliza y valida un correo; null si no sirve. */
export function normalizarCorreo(valor: unknown): string | null {
  if (typeof valor !== 'string') return null
  const correo = valor.trim().toLowerCase()
  if (correo.length > 254) return null
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) return null
  return correo
}

/** Alta idempotente: si el correo ya existe y estaba inactivo, lo reactiva. */
export async function suscribir(
  payload: Payload,
  correo: string,
): Promise<'nuevo' | 'reactivado' | 'ya_activo'> {
  const existentes = await payload.find({
    collection: 'subscribers',
    where: { email: { equals: correo } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  const actual = existentes.docs[0]
  if (actual) {
    if (actual.active === true) return 'ya_activo'
    await payload.update({
      collection: 'subscribers',
      id: actual.id,
      data: { active: true },
      overrideAccess: true,
    })
    return 'reactivado'
  }

  try {
    await payload.create({
      collection: 'subscribers',
      data: { email: correo, active: true },
      overrideAccess: true,
    })
    return 'nuevo'
  } catch (error) {
    // JRL: dos solicitudes simultáneas con el mismo correo chocan contra el índice único; el resultado ya es el deseado
    const tras = await payload.find({
      collection: 'subscribers',
      where: { email: { equals: correo } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (tras.docs.length > 0) return 'ya_activo'
    throw error
  }
}

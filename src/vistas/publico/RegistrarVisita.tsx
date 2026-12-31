'use client'

import { useEffect } from 'react'
import { esRed, origenDesdeReferrer } from '@/modelos/origen'

const UN_MES_EN_SEGUNDOS = 60 * 60 * 24 * 30

function leerCookieLocal(nombre: string): string {
  const parte = document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith(`${nombre}=`))
    ?.slice(nombre.length + 1)
  if (!parte) return ''
  try {
    return decodeURIComponent(parte)
  } catch {
    return parte
  }
}

function guardarCookieLocal(nombre: string, valor: string) {
  const seguro = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${nombre}=${encodeURIComponent(valor)}; Path=/; Max-Age=${UN_MES_EN_SEGUNDOS}; SameSite=Lax${seguro}`
}

/** Registra una visita por sesión y deja la cookie de origen para atribuir una futura suscripción. */
export function RegistrarVisita({ slug }: { slug: string }) {
  useEffect(() => {
    try {
      const clave = `visita:${slug}`
      if (sessionStorage.getItem(clave)) return
      sessionStorage.setItem(clave, '1')

      const utm = new URLSearchParams(window.location.search).get('utm_source')
      const cookie = leerCookieLocal('recado_origen')
      let red: string =
        esRed(utm) ? utm : esRed(cookie) ? cookie : ''

      if (!red) {
        red = origenDesdeReferrer(document.referrer, window.location.hostname) ?? 'directo'
      }

      if (esRed(red)) {
        guardarCookieLocal('recado_origen', red)
        guardarCookieLocal('recado_origen_slug', slug)
      }

      void fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, red, referrer: document.referrer.slice(0, 500) }),
        keepalive: true,
      }).catch(() => {
        // JRL: el tracking es best-effort; si falla no afecta la lectura
      })
    } catch {
      // JRL: sin sessionStorage o cookies (modo privado estricto) simplemente no se registra
    }
  }, [slug])

  return null
}

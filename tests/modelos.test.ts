import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  enlaceArticuloConUtm,
  enlaceSeguimiento,
  textoParaCompartir,
} from '../src/modelos/compartir.ts'
import { agregarEstadisticas } from '../src/modelos/estadisticas.ts'
import { revisarPulido } from '../src/modelos/ia.ts'
import { renderizarMarkdown, resumirTexto, textoPlano } from '../src/modelos/markdown.ts'
import {
  esRed,
  normalizarOrigen,
  origenDesdeReferrer,
} from '../src/modelos/origen.ts'
import { slugificar } from '../src/modelos/slug.ts'

test('slugificar quita tildes, signos y mayúsculas', () => {
  assert.equal(slugificar('¡Hola, mundo! Mañana'), 'hola-mundo-manana')
  assert.equal(slugificar('  ---  '), '')
  assert.equal(slugificar('Una reflexión sobre el silencio'), 'una-reflexion-sobre-el-silencio')
})

test('revisarPulido acepta JSON válido y también con bloque de código', () => {
  const copias = {
    linkedin: 'LinkedIn',
    x_twitter: 'X',
    instagram_facebook: 'Instagram',
    threads: 'Threads',
  }
  const valido = JSON.stringify({ polished: '  Texto pulido  ', resumen: ' Resumen corto ', socialCopies: copias })
  assert.deepEqual(revisarPulido(valido), {
    polished: 'Texto pulido',
    resumen: 'Resumen corto',
    socialCopies: copias,
  })
  assert.deepEqual(revisarPulido('```json\n' + valido + '\n```'), {
    polished: 'Texto pulido',
    resumen: 'Resumen corto',
    socialCopies: copias,
  })
})

test('revisarPulido rechaza respuestas incompletas o inválidas', () => {
  assert.equal(revisarPulido('no es json'), null)
  assert.equal(revisarPulido('{"polished":"x"}'), null)
  assert.equal(
    revisarPulido(
      JSON.stringify({
        polished: '',
        resumen: 'Resumen',
        socialCopies: { linkedin: 'a', x_twitter: 'b', instagram_facebook: 'c', threads: 'd' },
      }),
    ),
    null,
  )
  assert.equal(
    revisarPulido(
      JSON.stringify({
        polished: 'ok',
        resumen: 'Resumen',
        socialCopies: { linkedin: 'a', x_twitter: 'b', instagram_facebook: 'c', threads: '' },
      }),
    ),
    null,
  )
})

test('renderizarMarkdown escapa HTML y formatea lo básico', () => {
  const html = renderizarMarkdown(
    '# Título\n\nHola **mundo** y *noche*.\n\n- uno\n- dos\n\n> cita\n\n<script>alert(1)</script>',
  )
  assert.match(html, /<h1>Título<\/h1>/)
  assert.match(html, /<strong>mundo<\/strong>/)
  assert.match(html, /<em>noche<\/em>/)
  assert.match(html, /<ul>\n<li>uno<\/li>\n<li>dos<\/li>\n<\/ul>/)
  assert.match(html, /<blockquote><p>cita<\/p><\/blockquote>/)
  assert.ok(!html.includes('<script>'))
  assert.ok(html.includes('&lt;script&gt;'))
})

test('renderizarMarkdown solo convierte enlaces http(s)', () => {
  assert.match(
    renderizarMarkdown('[web](https://ejemplo.com)'),
    /<a href="https:\/\/ejemplo\.com" target="_blank" rel="noopener noreferrer">web<\/a>/,
  )
  assert.ok(!renderizarMarkdown('[malo](javascript:alert(1))').includes('<a '))
})

test('origen: valida redes, normaliza y deduce desde el referrer', () => {
  assert.equal(esRed('linkedin'), true)
  assert.equal(esRed('directo'), false)
  assert.equal(normalizarOrigen('x'), 'x')
  assert.equal(normalizarOrigen('cualquier-cosa'), 'directo')
  assert.equal(origenDesdeReferrer(''), null)
  assert.equal(origenDesdeReferrer('https://www.linkedin.com/feed/'), 'linkedin')
  assert.equal(origenDesdeReferrer('https://t.co/abc'), 'referido')
  assert.equal(origenDesdeReferrer('https://x.com/estado/1'), 'x')
  assert.equal(origenDesdeReferrer('https://www.threads.net/@alguien'), 'threads')
  assert.equal(origenDesdeReferrer('https://recadoapp.vercel.app/reflexion/x', 'recadoapp.vercel.app'), null)
})

test('compartir: enlaces con seguimiento y UTM por red', () => {
  assert.equal(
    enlaceSeguimiento('https://recadoapp.vercel.app/', 'mi-nota', 'linkedin'),
    'https://recadoapp.vercel.app/r/mi-nota/linkedin',
  )
  assert.equal(
    enlaceArticuloConUtm('https://recadoapp.vercel.app', 'mi-nota', 'x'),
    'https://recadoapp.vercel.app/reflexion/mi-nota?utm_source=x&utm_medium=social&utm_campaign=mi-nota',
  )
  assert.equal(
    enlaceArticuloConUtm('https://recadoapp.vercel.app', 'mi-nota', 'directo'),
    'https://recadoapp.vercel.app/reflexion/mi-nota',
  )
  assert.equal(
    textoParaCompartir('Hola mundo', 'https://recadoapp.vercel.app/r/mi-nota/x'),
    'Hola mundo\n\nhttps://recadoapp.vercel.app/r/mi-nota/x',
  )
})

test('estadisticas: suma visitas, clics y suscriptores activos por red y reflexión', () => {
  const resumen = agregarEstadisticas(
    [
      { tipo: 'clic', red: 'linkedin', slug: 'nota-a' },
      { tipo: 'pagina', red: 'linkedin', slug: 'nota-a' },
      { tipo: 'pagina', red: 'x', slug: 'nota-b' },
      { tipo: 'pagina', red: 'raro', slug: 'nota-b' },
    ],
    [
      { active: true, source: 'linkedin', sourceSlug: 'nota-a' },
      { active: true, source: 'directo' },
      { active: false, source: 'x', sourceSlug: 'nota-b' },
    ],
  )
  assert.deepEqual(resumen.totales, { paginas: 3, clics: 1, suscriptores: 2 })
  const linkedin = resumen.porRed.find((f) => f.origen === 'linkedin')
  assert.deepEqual(linkedin, { origen: 'linkedin', paginas: 1, clics: 1, suscriptores: 1 })
  const directo = resumen.porRed.find((f) => f.origen === 'directo')
  assert.deepEqual(directo, { origen: 'directo', paginas: 1, clics: 0, suscriptores: 1 })
  const notaA = resumen.porReflexion.find((f) => f.slug === 'nota-a')
  assert.deepEqual(notaA, { slug: 'nota-a', paginas: 1, clics: 1, suscriptores: 1 })
})

test('textoPlano limpia marcas de markdown para extractos', () => {
  assert.equal(
    textoPlano('## Título\n\nHola **mundo** con [enlace](https://ejemplo.com).\n\n- punto'),
    'Título Hola mundo con enlace. punto',
  )
})

test('renderizarMarkdown degrada títulos con nivelMinimo para no duplicar el h1', () => {
  const html = renderizarMarkdown('# Título\n\n## Sección', { nivelMinimo: 2 })
  assert.match(html, /<h2>Título<\/h2>/)
  assert.match(html, /<h3>Sección<\/h3>/)
  assert.ok(!html.includes('<h1>'))
})

test('resumirTexto corta en un espacio y agrega puntos suspensivos', () => {
  const texto = 'Una reflexión sobre el silencio y las ideas que aparecen cuando dejamos de hacer ruido'
  const resumen = resumirTexto(texto, 40)
  assert.ok(resumen.endsWith('…'))
  assert.ok(resumen.length <= 41)
  assert.equal(resumirTexto('Corto', 40), 'Corto')
  assert.ok(!/\s…$/.test(resumen))
})

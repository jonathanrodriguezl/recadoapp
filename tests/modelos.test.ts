import assert from 'node:assert/strict'
import { test } from 'node:test'
import { revisarPulido } from '../src/modelos/ia.ts'
import { renderizarMarkdown, textoPlano } from '../src/modelos/markdown.ts'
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
  const valido = JSON.stringify({ polished: '  Texto pulido  ', socialCopies: copias })
  assert.deepEqual(revisarPulido(valido), {
    polished: 'Texto pulido',
    socialCopies: copias,
  })
  assert.deepEqual(revisarPulido('```json\n' + valido + '\n```'), {
    polished: 'Texto pulido',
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
        socialCopies: { linkedin: 'a', x_twitter: 'b', instagram_facebook: 'c', threads: 'd' },
      }),
    ),
    null,
  )
  assert.equal(
    revisarPulido(
      JSON.stringify({
        polished: 'ok',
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
    /<a href="https:\/\/ejemplo\.com" target="_blank" rel="noopener noreferrer nofollow">web<\/a>/,
  )
  assert.ok(!renderizarMarkdown('[malo](javascript:alert(1))').includes('<a '))
})

test('textoPlano limpia marcas de markdown para extractos', () => {
  assert.equal(
    textoPlano('## Título\n\nHola **mundo** con [enlace](https://ejemplo.com).\n\n- punto'),
    'Título Hola mundo con enlace. punto',
  )
})

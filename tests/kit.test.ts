import assert from 'node:assert/strict'
import { test } from 'node:test'
import { normalizarKit, revisarKit } from '../src/modelos/kit.ts'

const kitValido = {
  reel: {
    gancho: ' ¿Y si el año no empieza el 1 de enero? ',
    desarrollo: 'Idea uno.\nIdea dos.',
    cierre: 'Leé la reflexión completa.',
    textoPantalla: 'No es una lista.\nEs claridad.',
  },
  slides: [
    { titulo: 'Portada', texto: 'Texto de portada' },
    { titulo: 'Idea 1', texto: 'Texto de la idea' },
    { titulo: 'Idea 2', texto: 'Texto de la idea' },
    { titulo: 'Idea 3', texto: 'Texto de la idea' },
    { titulo: 'Cierre', texto: 'Invitación final' },
  ],
  hiloX: ['1/3 Gancho', '2/3 Desarrollo', '3/3 Cierre'],
  whatsapp: 'Resumen corto para WhatsApp.',
}

test('revisarKit acepta un kit válido y recorta espacios', () => {
  const kit = revisarKit(JSON.stringify(kitValido))
  assert.ok(kit)
  assert.equal(kit.reel.gancho, '¿Y si el año no empieza el 1 de enero?')
  assert.equal(kit.slides.length, 5)
  assert.equal(kit.hiloX.length, 3)
  assert.equal(kit.whatsapp, 'Resumen corto para WhatsApp.')
})

test('revisarKit rechaza respuestas incompletas o inválidas', () => {
  assert.equal(revisarKit('no es json'), null)
  assert.equal(revisarKit(JSON.stringify({ ...kitValido, whatsapp: '' })), null)
  assert.equal(revisarKit(JSON.stringify({ ...kitValido, slides: [] })), null)
  assert.equal(
    revisarKit(JSON.stringify({ ...kitValido, reel: { ...kitValido.reel, gancho: '' } })),
    null,
  )
  assert.equal(revisarKit(JSON.stringify({ ...kitValido, hiloX: [] })), null)
})

test('normalizarKit conserva audioUrl y fondo válidos y descarta basura', () => {
  const kit = normalizarKit({
    ...kitValido,
    audioUrl: 'https://ejemplo.com/audio.mp3',
    fondo: 'blanco',
    generadoAt: '2027-01-02T10:00:00.000Z',
    otraCosa: 'x',
  })
  assert.ok(kit)
  assert.equal(kit.audioUrl, 'https://ejemplo.com/audio.mp3')
  assert.equal(kit.fondo, 'blanco')
  assert.equal(normalizarKit({ ...kitValido, fondo: 'rosa' })?.fondo, undefined)
  assert.equal(normalizarKit(null), null)
})

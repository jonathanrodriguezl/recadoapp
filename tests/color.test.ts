import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  ACENTO_POR_DEFECTO,
  colorSobreAcento,
  normalizarHex,
} from '../src/modelos/color.ts'

test('normalizarHex acepta solo hex de 6 dígitos y lo pasa a minúsculas', () => {
  assert.equal(normalizarHex('#FACC15'), '#facc15')
  assert.equal(normalizarHex('  #2563EB  '), '#2563eb')
  assert.equal(normalizarHex('facc15'), null)
  assert.equal(normalizarHex('#fff'), null)
  assert.equal(normalizarHex('#12345g'), null)
  assert.equal(normalizarHex('rojo'), null)
  assert.equal(normalizarHex(null), null)
  assert.equal(ACENTO_POR_DEFECTO, '#facc15')
})

test('colorSobreAcento elige texto oscuro o blanco según el contraste', () => {
  assert.equal(colorSobreAcento('#facc15'), '#171717')
  assert.equal(colorSobreAcento('#ffffff'), '#171717')
  assert.equal(colorSobreAcento('#171717'), '#ffffff')
  assert.equal(colorSobreAcento('#2563eb'), '#ffffff')
  assert.equal(colorSobreAcento('#7c3aed'), '#ffffff')
  // Un valor inválido cae al acento por defecto (amarillo → texto oscuro)
  assert.equal(colorSobreAcento('no-es-color'), '#171717')
})

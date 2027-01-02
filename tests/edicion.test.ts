import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dividirEnlaces } from '../src/modelos/enlaces.ts'
import { aplicarFormatoMarkdown } from '../src/modelos/markdownEdicion.ts'

test('dividirEnlaces detecta http(s) y www, limpia puntuación final', () => {
  const partes = dividirEnlaces('Mirá https://ejemplo.com/nota, y también www.otro.com.')
  const enlaces = partes.filter((p) => p.tipo === 'enlace')
  assert.equal(enlaces.length, 2)
  assert.equal(enlaces[0].href, 'https://ejemplo.com/nota')
  assert.equal(enlaces[1].href, 'https://www.otro.com')
  assert.ok(partes.some((p) => p.tipo === 'texto' && p.texto.includes(',')))
  assert.deepEqual(dividirEnlaces('sin enlaces'), [{ tipo: 'texto', texto: 'sin enlaces' }])
  assert.deepEqual(dividirEnlaces(''), [])
})

test('aplicarFormatoMarkdown convierte la línea seleccionada en H1/H2 y lo alterna', () => {
  const texto = 'Mi titular\nOtra línea'
  const h1 = aplicarFormatoMarkdown({ texto, inicio: 2, fin: 6, formato: 'h1' })
  assert.equal(h1.texto, '# Mi titular\nOtra línea')
  const h2 = aplicarFormatoMarkdown({ texto, inicio: 3, fin: 5, formato: 'h2' })
  assert.equal(h2.texto, '## Mi titular\nOtra línea')
  const sinFormato = aplicarFormatoMarkdown({
    texto: '## Mi titular\nOtra línea',
    inicio: 3,
    fin: 5,
    formato: 'h2',
  })
  assert.equal(sinFormato.texto, 'Mi titular\nOtra línea')
})

test('aplicarFormatoMarkdown aplica negrita, cursiva, código y enlace sobre la selección', () => {
  const negrita = aplicarFormatoMarkdown({
    texto: 'Hola mundo',
    inicio: 5,
    fin: 10,
    formato: 'negrita',
  })
  assert.equal(negrita.texto, 'Hola **mundo**')
  assert.deepEqual({ inicio: negrita.inicio, fin: negrita.fin }, { inicio: 7, fin: 12 })

  const quitar = aplicarFormatoMarkdown({
    texto: 'Hola **mundo**',
    inicio: 7,
    fin: 12,
    formato: 'negrita',
  })
  assert.equal(quitar.texto, 'Hola mundo')

  const vacio = aplicarFormatoMarkdown({ texto: '', inicio: 0, fin: 0, formato: 'cursiva' })
  assert.equal(vacio.texto, '*texto en cursiva*')
  assert.ok(vacio.fin > vacio.inicio)

  const enlace = aplicarFormatoMarkdown({
    texto: 'ver nota',
    inicio: 4,
    fin: 8,
    formato: 'enlace',
  })
  assert.equal(enlace.texto, 'ver [nota](https://)')
  assert.equal(enlace.texto.slice(enlace.inicio, enlace.fin), 'nota')
})

test('aplicarFormatoMarkdown pone listas y citas en varias líneas', () => {
  const texto = 'uno\ndos'
  const lista = aplicarFormatoMarkdown({ texto, inicio: 0, fin: texto.length, formato: 'lista' })
  assert.equal(lista.texto, '- uno\n- dos')
  const numerada = aplicarFormatoMarkdown({ texto, inicio: 0, fin: 1, formato: 'listaNumerada' })
  assert.equal(numerada.texto, '1. uno\ndos')
  const cita = aplicarFormatoMarkdown({ texto: 'cita', inicio: 0, fin: 0, formato: 'cita' })
  assert.equal(cita.texto, '> cita')
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  FONDOS_TARJETA,
  FORMATOS_IMAGEN,
  PALETAS_TARJETA,
  calcularDisposicion,
  envolverTexto,
  nombreArchivoImagen,
  recortarLineas,
} from '../src/modelos/imagenRedes.ts'

const medirDiez = (texto: string) => texto.length * 10

test('formatos de imagen cubren WhatsApp, Instagram/Threads, Facebook y X', () => {
  const claves = FORMATOS_IMAGEN.map((f) => f.clave)
  assert.deepEqual(claves, [
    'whatsapp-estado',
    'instagram-threads',
    'instagram-cuadrado',
    'facebook',
    'x',
  ])
  assert.equal(FORMATOS_IMAGEN[0].ancho, 1080)
  assert.equal(FORMATOS_IMAGEN[0].alto, 1920)
  assert.equal(nombreArchivoImagen('La cuenta regresiva.', 'x'), 'la-cuenta-regresiva-x.png')
})

test('envolverTexto respeta el ancho y parte palabras largas', () => {
  const texto = 'Hola mundo esto es una prueba de lineas'
  const lineas = envolverTexto(texto, 100, medirDiez)
  assert.ok(lineas.length > 1)
  assert.ok(lineas.every((l) => medirDiez(l) <= 100))
  assert.equal(lineas.join(' '), texto)

  const larga = envolverTexto('aaaaaaaaaaaaaaaaaaaa', 50, medirDiez)
  assert.ok(larga.every((l) => medirDiez(l) <= 50))
  assert.equal(larga.join(''), 'aaaaaaaaaaaaaaaaaaaa')
  assert.deepEqual(envolverTexto('   ', 100, medirDiez), [])
})

test('recortarLineas deja solo las líneas pedidas y agrega puntos suspensivos', () => {
  const lineas = ['Primera linea', 'Segunda linea', 'Tercera linea']
  const recortadas = recortarLineas(lineas, 2, 100, medirDiez)
  assert.equal(recortadas.length, 2)
  assert.equal(recortadas[0], 'Primera linea')
  assert.ok(recortadas[1].endsWith('…'))
  assert.ok(medirDiez(recortadas[1]) <= 100)
  assert.deepEqual(recortarLineas(lineas, 5, 100, medirDiez), lineas)
})

test('calcularDisposicion hace entrar título y resumen en todos los formatos', () => {
  const titulo = 'Un título bastante largo para probar cómo se ajusta la tarjeta en cada red social'
  const resumen =
    'Un resumen de prueba con varias palabras para comprobar que las líneas entran dentro del espacio disponible sin desbordar la tarjeta en ningún formato.'
  const medir = (texto: string, fuente: string) => {
    const coincide = /(\d+)px/.exec(fuente)
    const tam = coincide ? Number(coincide[1]) : 16
    return texto.length * tam * 0.55
  }

  for (const formato of FORMATOS_IMAGEN) {
    const d = calcularDisposicion(
      { ancho: formato.ancho, alto: formato.alto, titulo, resumen },
      medir,
      'Inter',
    )
    assert.ok(d.lineasTitulo.length >= 1 && d.lineasTitulo.length <= 6, formato.clave)
    const finTitulo = d.tituloY + d.lineasTitulo.length * d.tamTitulo * 1.14
    assert.ok(d.resumenY >= finTitulo - 1, `título y resumen se pisan en ${formato.clave}`)
    if (d.lineasResumen.length > 0) {
      const finResumen = d.resumenY + d.lineasResumen.length * d.tamResumen * 1.45
      assert.ok(
        finResumen <= d.yPie - d.margen * 0.4 + 1,
        `el resumen desborda el pie en ${formato.clave}`,
      )
    }
    assert.ok(d.tituloY >= d.margen + d.tamAvatar, formato.clave)
  }
})

test('fondos de la tarjeta: negro, blanco y amarillo con su paleta', () => {
  assert.deepEqual(
    FONDOS_TARJETA.map((f) => f.clave),
    ['negro', 'blanco', 'amarillo'],
  )
  for (const fondo of FONDOS_TARJETA) {
    const paleta = PALETAS_TARJETA[fondo.clave]
    assert.ok(paleta.fondo && paleta.texto && paleta.resumen && paleta.tenue && paleta.linea)
  }
  assert.equal(PALETAS_TARJETA.amarillo.fondo, '#facc15')
})

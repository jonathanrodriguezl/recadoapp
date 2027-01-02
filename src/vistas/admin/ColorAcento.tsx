'use client'

import { useField } from '@payloadcms/ui'
import { useState } from 'react'
import { ACENTO_POR_DEFECTO, colorSobreAcento, normalizarHex } from '@/modelos/color'

const PRESETS: { hex: string; nombre: string }[] = [
  { hex: '#facc15', nombre: 'Amarillo' },
  { hex: '#171717', nombre: 'Negro' },
  { hex: '#2563eb', nombre: 'Azul' },
  { hex: '#16a34a', nombre: 'Verde' },
  { hex: '#ea580c', nombre: 'Naranja' },
  { hex: '#dc2626', nombre: 'Rojo' },
  { hex: '#db2777', nombre: 'Rosa' },
  { hex: '#7c3aed', nombre: 'Violeta' },
]

/** Selector de color de acento para el global «Título y portada»: presets, selector nativo y hex. */
export function ColorAcento() {
  const { value, setValue } = useField<string>({ path: 'acento' })
  const valor = normalizarHex(value) ?? ACENTO_POR_DEFECTO
  const [texto, setTexto] = useState(valor)
  const textoValido = normalizarHex(texto)
  const sobre = colorSobreAcento(valor)

  function elegir(hex: string) {
    const limpio = normalizarHex(hex) ?? ACENTO_POR_DEFECTO
    setTexto(limpio)
    setValue(limpio)
  }

  return (
    <div className="reflex-color-admin">
      <div className="reflex-color-admin__muestra">
        <span
          className="reflex-color-admin__marca"
          style={{ background: valor, color: sobre }}
          aria-hidden="true"
        >
          Aa
        </span>
        <div>
          <p className="reflex-ia-admin__titulo">Vista previa del acento</p>
          <p className="reflex-ia-admin__ayuda">
            Botones, enlaces, pestaña activa y detalles usan este color en toda la página.
          </p>
        </div>
      </div>

      <div className="reflex-color-admin__paleta" role="group" aria-label="Colores sugeridos">
        {PRESETS.map(({ hex, nombre }) => {
          const activo = valor === hex
          return (
            <button
              key={hex}
              type="button"
              onClick={() => elegir(hex)}
              aria-label={`Usar ${nombre}`}
              aria-pressed={activo}
              title={`${nombre} (${hex})`}
              className={`reflex-color-admin__chip ${activo ? 'reflex-color-admin__chip--activo' : ''}`}
              style={{ background: hex }}
            >
              {activo && (
                <span style={{ color: colorSobreAcento(hex) }} aria-hidden="true">
                  ✓
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div className="reflex-color-admin__controles">
        <label className="reflex-color-admin__campo">
          <span>Otro color</span>
          <input
            type="color"
            value={valor}
            onChange={(e) => elegir(e.target.value)}
            aria-label="Elegir color de acento"
            className="reflex-color-admin__picker"
          />
        </label>
        <label className="reflex-color-admin__campo">
          <span>Hex</span>
          <input
            type="text"
            value={texto}
            onChange={(e) => {
              const siguiente = e.target.value
              setTexto(siguiente)
              const limpio = normalizarHex(siguiente)
              if (limpio) setValue(limpio)
            }}
            onBlur={() => {
              if (!textoValido) setTexto(valor)
            }}
            maxLength={7}
            spellCheck={false}
            placeholder="#facc15"
            aria-label="Código hexadecimal del color de acento"
            className="reflex-color-admin__hex"
          />
        </label>
      </div>

      {!textoValido && (
        <p className="reflex-ia-admin__error" role="alert">
          Escribí un color hex de 6 dígitos, por ejemplo #2563eb.
        </p>
      )}
    </div>
  )
}

/** Accesos destacados desde el admin de Payload al editor con IA (/escribir). */

export function BotonEditor() {
  return (
    <div
      style={{
        marginBottom: '24px',
        padding: '20px',
        borderRadius: '12px',
        border: '1px solid var(--theme-elevation-150)',
        background: 'var(--theme-elevation-50)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        flexWrap: 'wrap',
      }}
    >
      <div>
        <p style={{ margin: 0, fontWeight: 600, fontSize: '16px' }}>Editor con IA</p>
        <p style={{ margin: '4px 0 0', color: 'var(--theme-elevation-600)', fontSize: '13px' }}>
          Escribe sin distracciones, pule con Gemini, aprueba los copys y comparte con enlaces
          medidos por red.
        </p>
      </div>
      <a
        href="/escribir"
        style={{
          display: 'inline-block',
          padding: '10px 18px',
          borderRadius: '999px',
          background: 'var(--theme-elevation-800)',
          color: 'var(--theme-elevation-0)',
          textDecoration: 'none',
          fontWeight: 600,
          fontSize: '14px',
          whiteSpace: 'nowrap',
        }}
      >
        Abrir editor con IA →
      </a>
    </div>
  )
}

export function EnlaceEditor() {
  return (
    <a
      href="/escribir"
      style={{
        display: 'block',
        padding: '8px 12px',
        margin: '4px 0',
        borderRadius: '6px',
        color: 'var(--theme-text)',
        textDecoration: 'none',
        fontWeight: 600,
        fontSize: '14px',
      }}
    >
      ✳ Editor con IA
    </a>
  )
}

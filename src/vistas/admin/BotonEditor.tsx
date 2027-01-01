/** Accesos desde el admin de Payload al editor con IA (/escribir), a Estadísticas, a Campañas de correo y al sitio público. */

export function BotonEditor() {
  return (
    <div role="navigation" aria-label="Accesos de Reflexiones" className="reflex-accesos">
      <div className="reflex-accesos__texto">
        <p className="reflex-accesos__titulo">Editor con IA</p>
        <p className="reflex-accesos__descripcion">
          Escribe sin distracciones, pule con Gemini, aprueba los copys y comparte con enlaces
          medidos por red.
        </p>
      </div>
      <div className="reflex-accesos__botones">
        <a href="/escribir" className="reflex-accesos__boton reflex-accesos__boton--primario">
          Abrir editor con IA →
        </a>
        <a href="/estadisticas" className="reflex-accesos__boton">
          Estadísticas
        </a>
        <a href="/campanas" className="reflex-accesos__boton">
          Campañas de correo
        </a>
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          title="Se abre en una pestaña nueva"
          className="reflex-accesos__boton"
        >
          Ver sitio ↗
          <span className="reflex-accesos-sr"> (se abre en una pestaña nueva)</span>
        </a>
      </div>
    </div>
  )
}

export function EnlaceEditor() {
  return (
    <div role="navigation" aria-label="Accesos de Reflexiones" className="reflex-accesos-nav">
      <p className="reflex-accesos-nav__etiqueta">Reflexiones</p>
      <a
        href="/escribir"
        title="Escribir y pulir con IA"
        className="reflex-accesos-nav__enlace reflex-accesos-nav__enlace--destacado"
      >
        ✳ Editor con IA
      </a>
      <a href="/estadisticas" className="reflex-accesos-nav__enlace">
        Estadísticas
      </a>
      <a
        href="/campanas"
        title="Escribir y enviar campañas de correo a los suscriptores"
        className="reflex-accesos-nav__enlace"
      >
        Campañas de correo
      </a>
      <a
        href="/"
        target="_blank"
        rel="noreferrer"
        title="Se abre en una pestaña nueva"
        className="reflex-accesos-nav__enlace"
      >
        Ver sitio ↗
        <span className="reflex-accesos-sr"> (se abre en una pestaña nueva)</span>
      </a>
    </div>
  )
}

'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PropuestaPulido } from '@/modelos/ia'
import type { KitRedes } from '@/modelos/kit'
import {
  COPIAS_VACIAS,
  aReflexion,
  upsertReflexion,
  type CopiasRedes,
  type Reflexion,
} from './tipos'
import {
  REDES_COMPARTIR,
  enlaceSeguimiento,
  textoParaCompartir,
  type CampoCopy,
} from '@/modelos/compartir'
import type { Red } from '@/modelos/origen'
import { BarraMarkdown } from './BarraMarkdown'
import { PanelCompartir } from './PanelCompartir'
import { PanelIA } from './PanelIA'
import { PanelMultiplicar } from './PanelMultiplicar'
import { NavegacionPrincipal } from '@/vistas/navegacion/NavegacionPrincipal'
import {
  IconoBuscar,
  IconoChispa,
  IconoCheck,
  IconoCompartir,
  IconoEnfoque,
  IconoExterno,
  IconoLuna,
  IconoMas,
  IconoMultiplicar,
  IconoPanel,
  IconoPublicar,
  IconoSol,
} from './Iconos'

type EstadoGuardado = 'limpio' | 'guardando' | 'guardado' | 'error'

const DEMORA_AUTOGUARDADO = 2000

// JRL: clases compartidas por los botones de acción; en móvil van en una cuadrícula 2x2 para no desbordar
const CLASE_ACCION = 'boton h-9 px-3 text-xs sm:text-sm'

/** Payload REST responde { doc, message } en create y update; aceptamos también el documento suelto. */
function extraerDoc(datos: unknown): unknown {
  if (datos && typeof datos === 'object' && 'doc' in datos) {
    return (datos as { doc?: unknown }).doc
  }
  return datos
}

function extraerError(datos: unknown): string | null {
  if (!datos || typeof datos !== 'object') return null
  const d = datos as { error?: unknown; errors?: unknown }
  if (typeof d.error === 'string') return d.error
  if (Array.isArray(d.errors)) {
    const primero = d.errors[0] as { message?: unknown } | undefined
    if (typeof primero?.message === 'string') return primero.message
  }
  return null
}

function fechaLista(iso: string): string {
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return ''
  const hoy = new Date()
  if (fecha.toDateString() === hoy.toDateString()) {
    return fecha.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })
  }
  return fecha.toLocaleDateString('es', { day: 'numeric', month: 'short' })
}

const esperar = (ms: number) => new Promise<void>((resolver) => setTimeout(resolver, ms))

interface PropsEditor {
  iniciales: Reflexion[]
  urlSitio: string
  autorNombre: string
  autorFoto: string
  sitioTitulo: string
}

export function Editor({ iniciales, urlSitio, autorNombre, autorFoto, sitioTitulo }: PropsEditor) {
  const primera = iniciales[0]

  const [reflexiones, setReflexiones] = useState<Reflexion[]>(iniciales)
  const [id, setId] = useState<string | number | null>(primera?.id ?? null)
  const [titulo, setTitulo] = useState(primera?.title ?? '')
  const [contenido, setContenido] = useState(primera?.content ?? '')
  const [resumen, setResumen] = useState(primera?.resumen ?? '')
  const [kit, setKit] = useState<KitRedes | null>(primera?.kit ?? null)
  const [copias, setCopias] = useState<CopiasRedes>(primera?.socialCopies ?? COPIAS_VACIAS)
  const [publicada, setPublicada] = useState(primera?.publicada ?? false)
  const [slug, setSlug] = useState(primera?.slug ?? '')

  const [version, setVersion] = useState(0)
  const [guardado, setGuardado] = useState<EstadoGuardado>('limpio')
  const [busqueda, setBusqueda] = useState('')
  // JRL: en escritorio la lista arranca visible; en móvil es un panel superpuesto que arranca cerrado
  const [sidebarEscritorio, setSidebarEscritorio] = useState(true)
  const [sidebarMovil, setSidebarMovil] = useState(false)

  const [propuesta, setPropuesta] = useState<PropuestaPulido | null>(null)
  const [panelAbierto, setPanelAbierto] = useState(false)
  const [panelCompartir, setPanelCompartir] = useState(false)
  const [panelKit, setPanelKit] = useState(false)
  const [modoEnfoque, setModoEnfoque] = useState(false)
  const [copiadoBarra, setCopiadoBarra] = useState<string | null>(null)
  const temporizadorCopia = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [cargandoIA, setCargandoIA] = useState(false)
  const [aprobando, setAprobando] = useState(false)
  const [publicando, setPublicando] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [errorIA, setErrorIA] = useState<string | null>(null)

  const idRef = useRef<string | number | null>(id)
  const datosRef = useRef({ titulo, contenido })
  const resumenRef = useRef(primera?.resumen ?? '')
  const kitRef = useRef<KitRedes | null>(primera?.kit ?? null)
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)
  const guardandoRef = useRef(false)
  const pendienteRef = useRef(false)
  const extraPendienteRef = useRef<
    { socialCopies?: CopiasRedes; resumen?: string; kit?: KitRedes | null } | undefined
  >(undefined)
  const cambioPendienteRef = useRef(false)
  const cambiandoRef = useRef(false)
  const tituloRef = useRef<HTMLInputElement>(null)
  const contenidoRef = useRef<HTMLTextAreaElement | null>(null)

  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current)
      if (temporizadorCopia.current) clearTimeout(temporizadorCopia.current)
    },
    [],
  )

  // JRL: si la reflexión que se abre al entrar ya está publicada, mostramos sus enlaces en escritorio
  useEffect(() => {
    if (!primera?.publicada) return
    const momento = window.setTimeout(() => {
      if (window.innerWidth >= 1024) setPanelCompartir(true)
    }, 0)
    return () => window.clearTimeout(momento)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- JRL: solo al montar, con la reflexión inicial
  }, [])

  // JRL: en modo enfoque se sale con Escape
  useEffect(() => {
    if (!modoEnfoque) return
    function alTeclear(evento: KeyboardEvent) {
      if (evento.key === 'Escape') setModoEnfoque(false)
    }
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [modoEnfoque])

  function cambiarContenidoConSeleccion(nuevo: string, seleccion: { inicio: number; fin: number }) {
    datosRef.current = { ...datosRef.current, contenido: nuevo }
    cambioPendienteRef.current = true
    setContenido(nuevo)
    setVersion((v) => v + 1)
    requestAnimationFrame(() => {
      const area = contenidoRef.current
      if (!area) return
      area.focus()
      area.setSelectionRange(seleccion.inicio, seleccion.fin)
    })
  }

  const guardarBorrador = useCallback(
    async function guardar(extra?: {
      socialCopies?: CopiasRedes
      resumen?: string
      kit?: KitRedes | null
    }): Promise<Reflexion | null> {
      if (guardandoRef.current) {
        pendienteRef.current = true
        // JRL: si el guardado en curso termina antes de que salga este, no se pierden los copys aprobados
        if (extra?.socialCopies || extra?.resumen || extra?.kit !== undefined) {
          extraPendienteRef.current = { ...(extraPendienteRef.current ?? {}), ...extra }
        }
        return null
      }

      const snapshot = { ...datosRef.current }
      const extras = extra ?? extraPendienteRef.current
      extraPendienteRef.current = undefined

      if (idRef.current === null && !snapshot.titulo.trim() && !snapshot.contenido.trim()) {
        cambioPendienteRef.current = false
        return null
      }

      guardandoRef.current = true
      cambioPendienteRef.current = false
      setGuardado('guardando')

      const cuerpoBase = {
        title: snapshot.titulo,
        content: snapshot.contenido,
        resumen: extras?.resumen ?? resumenRef.current,
        kit: extras?.kit !== undefined ? extras.kit : kitRef.current,
        ...(extras?.socialCopies ? { socialCopies: extras.socialCopies } : {}),
      }

      try {
        const esNueva = idRef.current === null
        const respuesta = await fetch(
          esNueva
            ? '/api/reflections?draft=true'
            : `/api/reflections/${idRef.current}?draft=true`,
          {
            method: esNueva ? 'POST' : 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            // JRL: si se navega al panel o a estadísticas antes de los 2 s, el guardado pendiente igual llega
            keepalive: true,
            body: JSON.stringify(
              esNueva
                ? { ...cuerpoBase, status: 'draft', _status: 'draft' }
                : { ...cuerpoBase, _status: 'draft' },
            ),
          },
        )

        if (!respuesta.ok) {
          if (respuesta.status === 401 || respuesta.status === 403) {
            setAviso('Tu sesión venció o entraste desde otra dirección. Iniciá sesión de nuevo para guardar.')
          }
          throw new Error(`No se pudo guardar (${respuesta.status})`)
        }

        const guardada = aReflexion(extraerDoc(await respuesta.json()))

        if (esNueva && idRef.current === null) {
          idRef.current = guardada.id
          setId(guardada.id)
        }

        // JRL: la lista muestra lo que hay en el editor aunque el usuario haya seguido escribiendo durante el guardado
        if (idRef.current === guardada.id) setSlug(guardada.slug)
        setReflexiones((prev) =>
          upsertReflexion(prev, {
            ...guardada,
            title: snapshot.titulo,
            content: snapshot.contenido,
            resumen: extras?.resumen ?? guardada.resumen,
            kit: extras?.kit !== undefined ? extras.kit : guardada.kit,
            socialCopies: extras?.socialCopies ?? guardada.socialCopies,
            updatedAt: guardada.updatedAt || new Date().toISOString(),
          }),
        )
        setGuardado('guardado')
        return guardada
      } catch {
        setGuardado('error')
        return null
      } finally {
        guardandoRef.current = false
        if (pendienteRef.current) {
          pendienteRef.current = false
          void guardar()
        }
      }
    },
    [],
  )

  // Autoguardado silencioso: cada cambio del usuario programa un guardado a los 2 segundos.
  useEffect(() => {
    if (version === 0) return
    if (temporizador.current) clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => {
      void guardarBorrador()
    }, DEMORA_AUTOGUARDADO)
    return () => {
      if (temporizador.current) clearTimeout(temporizador.current)
    }
  }, [version, guardarBorrador])

  /** Espera a que termine cualquier guardado en curso. */
  async function esperarGuardado() {
    while (guardandoRef.current) await esperar(50)
  }

  /** Vacía los cambios pendientes (temporizador incluido) antes de cambiar de reflexión. */
  async function volcar() {
    if (temporizador.current) clearTimeout(temporizador.current)
    await esperarGuardado()
    if (cambioPendienteRef.current || pendienteRef.current) {
      await guardarBorrador()
      await esperarGuardado()
    }
  }

  function cambiarTitulo(valor: string) {
    datosRef.current = { ...datosRef.current, titulo: valor }
    cambioPendienteRef.current = true
    setTitulo(valor)
    setVersion((v) => v + 1)
  }

  function cambiarContenido(valor: string) {
    datosRef.current = { ...datosRef.current, contenido: valor }
    cambioPendienteRef.current = true
    setContenido(valor)
    setVersion((v) => v + 1)
  }

  function alSalir() {
    if (!cambioPendienteRef.current) return
    if (temporizador.current) clearTimeout(temporizador.current)
    void guardarBorrador()
  }

  async function abrir(r: Reflexion, opciones?: { compartir?: boolean }) {
    if (cambiandoRef.current) return
    if (r.id === idRef.current) {
      if (opciones?.compartir) abrirCompartir()
      return
    }
    cambiandoRef.current = true
    try {
      await volcar()
      idRef.current = r.id
      datosRef.current = { titulo: r.title, contenido: r.content }
      cambioPendienteRef.current = false
      setId(r.id)
      setTitulo(r.title)
      setContenido(r.content)
      setResumen(r.resumen)
      resumenRef.current = r.resumen
      setKit(r.kit)
      kitRef.current = r.kit
      setCopias(r.socialCopies)
      setPublicada(r.publicada)
      setSlug(r.slug)
      setPropuesta(null)
      setPanelAbierto(false)
      setPanelKit(false)
      // JRL: al abrir una publicada mostramos sus enlaces para compartir; en móvil solo si lo pidieron (el panel tapa el editor)
      setPanelCompartir(
        Boolean(opciones?.compartir) || (r.publicada && window.innerWidth >= 1024),
      )
      setErrorIA(null)
      setAviso(null)
      setGuardado('limpio')
      setSidebarMovil(false)
    } finally {
      cambiandoRef.current = false
    }
  }

  async function abrirParaCompartir(r: Reflexion) {
    await abrir(r, { compartir: true })
  }

  async function nueva() {
    if (cambiandoRef.current) return
    cambiandoRef.current = true
    try {
      await volcar()
      idRef.current = null
      datosRef.current = { titulo: '', contenido: '' }
      cambioPendienteRef.current = false
      setId(null)
      setTitulo('')
      setContenido('')
      setResumen('')
      resumenRef.current = ''
      setKit(null)
      kitRef.current = null
      setCopias(COPIAS_VACIAS)
      setPublicada(false)
      setSlug('')
      setPropuesta(null)
      setPanelAbierto(false)
      setPanelCompartir(false)
      setPanelKit(false)
      setErrorIA(null)
      setAviso(null)
      setGuardado('limpio')
      setSidebarMovil(false)
      requestAnimationFrame(() => tituloRef.current?.focus())
    } finally {
      cambiandoRef.current = false
    }
  }

  async function pulirConIA() {
    if (cargandoIA) return
    if (!contenido.trim()) {
      setErrorIA('Escribe algo primero para poder pulirlo.')
      return
    }
    if (temporizador.current) clearTimeout(temporizador.current)
    setCargandoIA(true)
    setErrorIA(null)
    setAviso(null)
    try {
      const respuesta = await fetch('/api/ai/polish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ title: titulo, content: contenido }),
      })
      const datos = (await respuesta.json().catch(() => null)) as
        | (PropuestaPulido & { error?: string })
        | null

      if (!respuesta.ok || !datos?.polished || !datos.resumen || !datos.socialCopies) {
        throw new Error(datos?.error ?? 'La IA no respondió bien. Intenta de nuevo.')
      }

      setPropuesta({
        polished: datos.polished,
        resumen: datos.resumen,
        socialCopies: datos.socialCopies,
      })
      setPanelCompartir(false)
      setPanelKit(false)
      setPanelAbierto(true)
    } catch (error) {
      setErrorIA(error instanceof Error ? error.message : 'No se pudo pulir el texto.')
    } finally {
      setCargandoIA(false)
    }
  }

  async function aprobarCambios() {
    if (!propuesta || aprobando) return
    const actual = propuesta
    if (temporizador.current) clearTimeout(temporizador.current)
    datosRef.current = { titulo: datosRef.current.titulo, contenido: actual.polished }
    resumenRef.current = actual.resumen
    setContenido(actual.polished)
    setResumen(actual.resumen)
    setCopias(actual.socialCopies)
    setPropuesta(null)
    setPanelAbierto(false)
    setErrorIA(null)
    setAprobando(true)
    try {
      await guardarBorrador({ socialCopies: actual.socialCopies, resumen: actual.resumen })
    } finally {
      setAprobando(false)
    }
  }

  async function publicar() {
    if (publicando) return
    if (!titulo.trim()) {
      setAviso('Ponle un título antes de publicar.')
      return
    }
    if (!contenido.trim()) {
      setAviso('Escribe algo antes de publicar.')
      return
    }

    if (temporizador.current) clearTimeout(temporizador.current)
    setPublicando(true)
    setAviso(null)
    setErrorIA(null)

    try {
      await esperarGuardado()

      const cuerpo = {
        title: titulo,
        content: contenido,
        resumen: resumenRef.current,
        kit: kitRef.current,
        socialCopies: copias,
        status: 'published',
        _status: 'published',
        publishedAt: new Date().toISOString(),
      }

      const esNueva = idRef.current === null
      const respuesta = await fetch(
        esNueva ? '/api/reflections' : `/api/reflections/${idRef.current}?draft=false`,
        {
          method: esNueva ? 'POST' : 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify(cuerpo),
        },
      )

      const datos = (await respuesta.json().catch(() => null)) as unknown
      const error = extraerError(datos)
      const doc = extraerDoc(datos) as { id?: string | number } | null

      if (!respuesta.ok || !doc?.id) {
        throw new Error(error ?? `No se pudo publicar (${respuesta.status})`)
      }

      const guardada = aReflexion(doc)
      idRef.current = guardada.id
      cambioPendienteRef.current = false
      setId(guardada.id)
      setSlug(guardada.slug)
      setPublicada(true)
      setGuardado('guardado')
      setReflexiones((prev) =>
        upsertReflexion(prev, {
          ...guardada,
          title: titulo,
          content: contenido,
          resumen: resumenRef.current,
          kit: kitRef.current,
          socialCopies: copias,
        }),
      )
      setAviso('Publicada. Ya podés copiar los textos y enlaces para cada red.')
      setPanelAbierto(false)
      setPanelKit(false)
      setPanelCompartir(true)
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : 'No se pudo publicar.'
      setAviso(
        mensaje.includes('not allowed')
          ? 'No se pudo publicar: tu sesión venció o entraste desde otra dirección. Recargá e iniciá sesión de nuevo.'
          : mensaje,
      )
    } finally {
      setPublicando(false)
    }
  }

  function abrirCompartir() {
    setPanelAbierto(false)
    setPanelKit(false)
    setPanelCompartir(true)
  }

  function abrirMultiplicar() {
    setPanelAbierto(false)
    setPanelCompartir(false)
    setPanelKit(true)
  }

  // JRL: los cambios del kit se autoguardan como borrador (setVersion dispara el debounce de 2 s)
  function actualizarKit(nuevo: KitRedes | null) {
    kitRef.current = nuevo
    setKit(nuevo)
    setVersion((v) => v + 1)
  }

  function marcarCopiado(clave: string) {
    setCopiadoBarra(clave)
    if (temporizadorCopia.current) clearTimeout(temporizadorCopia.current)
    temporizadorCopia.current = setTimeout(() => setCopiadoBarra(null), 1600)
  }

  // JRL: barra visible para publicadas: copia el texto de la red + su enlace con seguimiento en un clic
  async function copiarParaRed(clave: Red, campo: CampoCopy) {
    if (!slug) return
    const texto = textoParaCompartir(copias[campo] ?? '', enlaceSeguimiento(urlSitio, slug, clave))
    try {
      await navigator.clipboard.writeText(texto)
      marcarCopiado(clave)
    } catch {
      // JRL: sin portapapeles, el panel «Compartir» deja el texto visible para copiar a mano
    }
  }

  async function copiarEnlacePublicado() {
    if (!slug) return
    try {
      await navigator.clipboard.writeText(`${urlSitio.replace(/\/+$/, '')}/reflexion/${slug}`)
      marcarCopiado('enlace')
    } catch {
      // JRL: sin portapapeles no hay nada que hacer
    }
  }

  function alternarSidebar() {
    if (window.innerWidth < 768) setSidebarMovil((v) => !v)
    else setSidebarEscritorio((v) => !v)
  }

  function alternarTema() {
    // JRL: el tema vive como clase en <html> (no en estado de React); los íconos se muestran con CSS según .dark
    const nuevo = !document.documentElement.classList.contains('dark')
    document.documentElement.classList.toggle('dark', nuevo)
    try {
      localStorage.setItem('tema', nuevo ? 'oscuro' : 'claro')
    } catch {
      // JRL: sin localStorage el tema solo dura la sesión
    }
  }

  const filtradas = useMemo(() => {
    const consulta = busqueda.trim().toLowerCase()
    if (!consulta) return reflexiones
    return reflexiones.filter((r) =>
      `${r.title} ${r.content}`.toLowerCase().includes(consulta),
    )
  }, [reflexiones, busqueda])

  return (
    <div className="flex h-dvh flex-col bg-fondo text-texto">
      {/* JRL: enlace para saltar la barra en teclado */}
      <a
        href="#editor-principal"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-realce focus:px-3 focus:py-2 focus:text-sm focus-visible:outline-2 focus-visible:outline-texto"
      >
        Saltar al editor
      </a>

      {modoEnfoque && (
        <button
          type="button"
          onClick={() => setModoEnfoque(false)}
          className="boton boton-ghost boton-tenue fixed right-4 top-4 z-40 h-8 px-3 text-xs"
          title="Salir del modo enfoque (Esc)"
        >
          Salir de enfoque · Esc
        </button>
      )}

      {!modoEnfoque && (
      <header className="shrink-0 border-b border-borde">
        {/* JRL: fila de navegación persistente; en móvil las pestañas pasan a una segunda fila para no desbordar */}
        <div className="flex min-h-12 flex-wrap items-center gap-x-1 gap-y-1 px-2 py-1.5 sm:px-3">
          <button
            type="button"
            onClick={alternarSidebar}
            aria-label="Mostrar u ocultar la lista"
            className="boton boton-ghost boton-tenue h-9 w-9 shrink-0 p-0"
          >
            <IconoPanel />
          </button>

          <NavegacionPrincipal
            activa="escribir"
            className="order-last basis-full md:order-none md:basis-auto"
          />

          <div className="ml-auto flex min-w-0 items-center gap-1">
            <p
              role="status"
              className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-xs text-tenue"
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  publicada ? 'bg-emerald-500' : 'bg-tenue/40'
                }`}
              />
              {publicada ? 'Publicada' : id === null ? 'Nueva' : 'Borrador'}

              {guardado === 'guardando' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 rounded-full border border-tenue border-t-transparent motion-safe:animate-spin"
                    />
                    Guardando…
                  </span>
                </>
              )}
              {guardado === 'guardado' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5">
                    <IconoCheck width={12} height={12} />
                    Guardado
                  </span>
                </>
              )}
              {guardado === 'error' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-red-500">No se pudo guardar</span>
                </>
              )}
            </p>

            {publicada && slug && (
              <a
                href={`/reflexion/${slug}`}
                target="_blank"
                rel="noreferrer"
                aria-label="Ver publicada (se abre en una pestaña nueva)"
                title="Ver la reflexión publicada (se abre en una pestaña nueva)"
                className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-1.5 text-xs font-medium text-tenue underline underline-offset-2 transition-colors outline-none hover:text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto"
              >
                <span className="hidden sm:inline">Ver publicada</span>
                <IconoExterno width={13} height={13} />
              </a>
            )}
          </div>

          <button
            type="button"
            onClick={() => setModoEnfoque(true)}
            aria-label="Modo enfoque: solo el lienzo de escritura"
            title="Modo enfoque (solo el lienzo)"
            className="boton boton-ghost boton-tenue h-9 w-9 shrink-0 p-0"
          >
            <IconoEnfoque />
          </button>

          <button
            type="button"
            onClick={alternarTema}
            aria-label="Cambiar entre modo claro y oscuro"
            className="boton boton-ghost boton-tenue h-9 w-9 shrink-0 p-0"
          >
            <IconoSol className="hidden dark:block" />
            <IconoLuna className="dark:hidden" />
          </button>
        </div>

        {/* JRL: barra de acciones de IA siempre visible; en móvil ocupa dos filas fijas en vez de desplazarse */}
        <div className="grid grid-cols-2 gap-1.5 border-t border-borde px-2 py-1.5 sm:flex sm:items-center sm:px-3">
          <button
            type="button"
            onClick={() => void pulirConIA()}
            disabled={cargandoIA || publicando}
            className={`${CLASE_ACCION} boton-outline`}
          >
            <IconoChispa width={15} height={15} />
            {cargandoIA ? 'Puliendo…' : 'Pulir con IA'}
          </button>

          <button
            type="button"
            onClick={abrirMultiplicar}
            disabled={publicando}
            title="Una idea → todo: reel, carrusel, hilo de X, WhatsApp, audio y clip"
            className={`${CLASE_ACCION} boton-outline`}
          >
            <IconoMultiplicar width={15} height={15} />
            Multiplicar
          </button>

          <button
            type="button"
            onClick={() => void aprobarCambios()}
            disabled={!propuesta || aprobando || publicando}
            title={propuesta ? 'Reemplazar el borrador y guardar los copys' : 'Primero pídele una propuesta a la IA'}
            className={`${CLASE_ACCION} boton-ghost`}
          >
            <IconoCheck width={15} height={15} />
            {aprobando ? 'Guardando…' : 'Aprobar cambios'}
          </button>

          <button
            type="button"
            onClick={abrirCompartir}
            className={`${CLASE_ACCION} ${publicada ? 'boton-outline' : 'boton-ghost'}`}
          >
            <IconoCompartir width={15} height={15} />
            Compartir
          </button>

          <button
            type="button"
            onClick={() => void publicar()}
            disabled={publicando || aprobando || cargandoIA}
            className="boton boton-primario h-9 px-3 text-xs sm:ml-auto sm:text-sm"
          >
            <IconoPublicar width={15} height={15} />
            {publicando ? 'Publicando…' : 'Aprobar y Publicar'}
          </button>
        </div>
      </header>
      )}

      {!modoEnfoque && (aviso || errorIA) && (
        <div
          role="status"
          className="flex shrink-0 items-center justify-between gap-3 border-b border-borde bg-realce px-4 py-2 text-xs"
        >
          <span className={errorIA ? 'text-red-500' : 'text-tenue'}>{errorIA ?? aviso}</span>
          <button
            type="button"
            onClick={() => {
              setAviso(null)
              setErrorIA(null)
            }}
            className="text-tenue underline underline-offset-2 hover:text-texto"
          >
            Cerrar
          </button>
        </div>
      )}

      {!modoEnfoque && publicada && slug && (
        <section
          aria-label="Compartir esta reflexión"
          className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-borde bg-realce/40 px-2 py-1.5 sm:px-3"
        >
          <span className="mr-1 text-[11px] font-medium uppercase tracking-wider text-tenue">
            Compartir
          </span>
          {REDES_COMPARTIR.map(({ clave, nombre, campo }) => (
            <button
              key={clave}
              type="button"
              onClick={() => void copiarParaRed(clave, campo)}
              title={`Copiar texto + enlace con seguimiento para ${nombre}`}
              className="boton boton-outline h-8 px-2.5 text-xs"
            >
              {copiadoBarra === clave && <IconoCheck width={13} height={13} />}
              {copiadoBarra === clave ? 'Copiado' : nombre}
            </button>
          ))}
          <button
            type="button"
            onClick={() => void copiarEnlacePublicado()}
            title="Copiar el enlace público del artículo"
            className="boton boton-ghost h-8 px-2.5 text-xs"
          >
            {copiadoBarra === 'enlace' ? 'Enlace copiado' : 'Copiar enlace'}
          </button>
          <button
            type="button"
            onClick={abrirCompartir}
            className="boton boton-ghost ml-auto h-8 px-2.5 text-xs"
          >
            Ver panel →
          </button>
        </section>
      )}

      <div className="relative flex min-h-0 flex-1">
        {!modoEnfoque && (
        <aside
          aria-label="Lista de reflexiones"
          className={`absolute inset-y-0 left-0 z-20 w-72 shrink-0 flex-col border-r border-borde bg-fondo shadow-xl md:static md:z-auto md:shadow-none ${
            sidebarMovil ? 'flex' : 'hidden'
          } ${sidebarEscritorio ? 'md:flex' : 'md:hidden'}`}
        >
          <div className="space-y-3 border-b border-borde p-3">
            <button
              type="button"
              onClick={() => void nueva()}
              className="boton boton-outline h-9 w-full text-sm"
            >
              <IconoMas width={16} height={16} />
              Nueva reflexión
            </button>

            <div className="relative">
              <IconoBuscar
                width={15}
                height={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tenue"
              />
              <input
                type="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar…"
                aria-label="Buscar reflexiones"
                className="w-full rounded-lg border border-borde bg-transparent py-1.5 pl-8 pr-3 text-sm outline-none placeholder:text-tenue/70 focus:border-tenue/50"
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {filtradas.length === 0 ? (
              <p className="px-2 py-6 text-center text-xs text-tenue">
                {reflexiones.length === 0 ? 'Todavía no hay reflexiones.' : 'Nada coincide con la búsqueda.'}
              </p>
            ) : (
              <ul className="space-y-0.5">
                {filtradas.map((r) => {
                  const activa = r.id === id
                  return (
                    <li
                      key={String(r.id)}
                      className={`flex items-start gap-0.5 rounded-lg border-l-2 transition-colors ${
                        activa
                          ? 'border-acento bg-acento/10'
                          : 'border-transparent hover:bg-realce/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void abrir(r)}
                        className="min-w-0 flex-1 rounded-lg px-3 py-2.5 text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto"
                      >
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-sm font-medium">
                            {r.title.trim() || 'Sin título'}
                          </span>
                          <span className="shrink-0 text-[11px] text-tenue">
                            {fechaLista(r.updatedAt)}
                          </span>
                        </span>
                        <span className="mt-0.5 flex items-center gap-1.5">
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${
                              r.publicada ? 'bg-emerald-500' : 'bg-tenue/40'
                            }`}
                          />
                          <span className="truncate text-xs text-tenue">
                            {r.publicada ? 'Publicada' : 'Borrador'}
                            {r.content.trim() ? ` · ${r.content.trim().slice(0, 40)}` : ''}
                          </span>
                        </span>
                      </button>

                      {r.publicada && (
                        <button
                          type="button"
                          onClick={() => void abrirParaCompartir(r)}
                          title="Copiar enlaces para redes"
                          aria-label={`Compartir «${r.title.trim() || 'Sin título'}» en redes`}
                          className="boton boton-ghost boton-tenue mt-1.5 mr-1.5 h-8 w-8 shrink-0 p-0"
                        >
                          <IconoCompartir width={15} height={15} />
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </aside>
        )}

        <main id="editor-principal" tabIndex={-1} className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div
            className={`mx-auto flex w-full flex-1 flex-col overflow-hidden ${
              modoEnfoque ? 'max-w-4xl px-6 pt-6 md:px-12' : 'max-w-3xl px-5 md:px-10'
            }`}
          >
            <input
              ref={tituloRef}
              value={titulo}
              onChange={(e) => cambiarTitulo(e.target.value)}
              onBlur={alSalir}
              placeholder="Sin título"
              aria-label="Título de la reflexión"
              className="w-full shrink-0 bg-transparent pb-3 pt-8 text-2xl font-semibold tracking-tight outline-none placeholder:text-tenue/40 md:text-3xl"
            />

            {!modoEnfoque && (
              <div className="mb-3">
                <BarraMarkdown
                  textareaRef={contenidoRef}
                  valor={contenido}
                  onCambiar={cambiarContenidoConSeleccion}
                />
              </div>
            )}

            <textarea
              ref={contenidoRef}
              value={contenido}
              onChange={(e) => cambiarContenido(e.target.value)}
              onBlur={alSalir}
              placeholder="Escribe tu reflexión…"
              aria-label="Contenido de la reflexión"
              spellCheck
              className={`min-h-0 w-full flex-1 resize-none bg-transparent font-mono leading-7 outline-none placeholder:text-tenue/40 ${
                modoEnfoque ? 'pb-16 text-base md:text-[17px] md:leading-8' : 'pb-16 text-[15px]'
              }`}
            />
          </div>
        </main>

        {!modoEnfoque && (panelAbierto && propuesta ? (
          <PanelIA
            antes={{ titulo, contenido }}
            propuesta={propuesta}
            aprobando={aprobando}
            onCerrar={() => setPanelAbierto(false)}
            onAprobar={() => void aprobarCambios()}
          />
        ) : panelCompartir ? (
          <PanelCompartir
            slug={slug}
            titulo={titulo}
            resumen={resumen}
            contenido={contenido}
            autor={autorNombre}
            autorFoto={autorFoto}
            sitioTitulo={sitioTitulo}
            publicada={publicada}
            copias={copias}
            urlSitio={urlSitio}
            onCerrar={() => setPanelCompartir(false)}
            onGenerarCopys={() => {
              setPanelCompartir(false)
              void pulirConIA()
            }}
          />
        ) : panelKit ? (
          <PanelMultiplicar
            slug={slug}
            titulo={titulo}
            contenido={contenido}
            resumen={resumen}
            autor={autorNombre}
            autorFoto={autorFoto}
            sitioTitulo={sitioTitulo}
            urlSitio={urlSitio}
            publicada={publicada}
            kit={kit}
            onCambiarKit={actualizarKit}
            onCerrar={() => setPanelKit(false)}
          />
        ) : null)}
      </div>
    </div>
  )
}

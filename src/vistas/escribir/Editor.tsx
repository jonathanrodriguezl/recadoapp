'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PropuestaPulido } from '@/modelos/ia'
import {
  COPIAS_VACIAS,
  aReflexion,
  upsertReflexion,
  type CopiasRedes,
  type Reflexion,
} from './tipos'
import { PanelCompartir } from './PanelCompartir'
import { PanelIA } from './PanelIA'
import {
  IconoBuscar,
  IconoChispa,
  IconoCheck,
  IconoCompartir,
  IconoEstadisticas,
  IconoLuna,
  IconoMas,
  IconoPanel,
  IconoPublicar,
  IconoSol,
} from './Iconos'

type EstadoGuardado = 'limpio' | 'guardando' | 'guardado' | 'error'

const DEMORA_AUTOGUARDADO = 2000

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

export function Editor({ iniciales, urlSitio }: { iniciales: Reflexion[]; urlSitio: string }) {
  const primera = iniciales[0]

  const [reflexiones, setReflexiones] = useState<Reflexion[]>(iniciales)
  const [id, setId] = useState<string | number | null>(primera?.id ?? null)
  const [titulo, setTitulo] = useState(primera?.title ?? '')
  const [contenido, setContenido] = useState(primera?.content ?? '')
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
  const [cargandoIA, setCargandoIA] = useState(false)
  const [aprobando, setAprobando] = useState(false)
  const [publicando, setPublicando] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [errorIA, setErrorIA] = useState<string | null>(null)

  const idRef = useRef<string | number | null>(id)
  const datosRef = useRef({ titulo, contenido })
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)
  const guardandoRef = useRef(false)
  const pendienteRef = useRef(false)
  const extraPendienteRef = useRef<{ socialCopies?: CopiasRedes } | undefined>(undefined)
  const cambioPendienteRef = useRef(false)
  const cambiandoRef = useRef(false)
  const tituloRef = useRef<HTMLInputElement>(null)

  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current)
    },
    [],
  )

  const guardarBorrador = useCallback(
    async function guardar(extra?: { socialCopies?: CopiasRedes }): Promise<Reflexion | null> {
      if (guardandoRef.current) {
        pendienteRef.current = true
        // JRL: si el guardado en curso termina antes de que salga este, no se pierden los copys aprobados
        if (extra?.socialCopies) extraPendienteRef.current = extra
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
            body: JSON.stringify(
              esNueva
                ? { ...cuerpoBase, status: 'draft', _status: 'draft' }
                : { ...cuerpoBase, _status: 'draft' },
            ),
          },
        )

        if (!respuesta.ok) throw new Error(`No se pudo guardar (${respuesta.status})`)

        const guardada = aReflexion((await respuesta.json()) as unknown)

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

  async function abrir(r: Reflexion) {
    if (cambiandoRef.current || r.id === idRef.current) return
    cambiandoRef.current = true
    try {
      await volcar()
      idRef.current = r.id
      datosRef.current = { titulo: r.title, contenido: r.content }
      cambioPendienteRef.current = false
      setId(r.id)
      setTitulo(r.title)
      setContenido(r.content)
      setCopias(r.socialCopies)
      setPublicada(r.publicada)
      setSlug(r.slug)
      setPropuesta(null)
      setPanelAbierto(false)
      setPanelCompartir(false)
      setErrorIA(null)
      setAviso(null)
      setGuardado('limpio')
      setSidebarMovil(false)
    } finally {
      cambiandoRef.current = false
    }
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
      setCopias(COPIAS_VACIAS)
      setPublicada(false)
      setSlug('')
      setPropuesta(null)
      setPanelAbierto(false)
      setPanelCompartir(false)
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

      if (!respuesta.ok || !datos?.polished || !datos.socialCopies) {
        throw new Error(datos?.error ?? 'La IA no respondió bien. Intenta de nuevo.')
      }

      setPropuesta({ polished: datos.polished, socialCopies: datos.socialCopies })
      setPanelCompartir(false)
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
    setContenido(actual.polished)
    setCopias(actual.socialCopies)
    setPropuesta(null)
    setPanelAbierto(false)
    setErrorIA(null)
    setAprobando(true)
    try {
      await guardarBorrador({ socialCopies: actual.socialCopies })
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
      const doc = datos as { id?: string | number } | null

      if (!respuesta.ok || !doc?.id) {
        throw new Error(error ?? `No se pudo publicar (${respuesta.status})`)
      }

      const guardada = aReflexion(datos)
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
          socialCopies: copias,
        }),
      )
      setAviso('Publicada. Se disparó la newsletter y el webhook de redes.')
      setPanelAbierto(false)
      setPanelCompartir(true)
    } catch (error) {
      setAviso(error instanceof Error ? error.message : 'No se pudo publicar.')
    } finally {
      setPublicando(false)
    }
  }

  function abrirCompartir() {
    setPanelAbierto(false)
    setPanelCompartir(true)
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
      <header className="shrink-0 border-b border-borde">
        <div className="flex h-11 items-center justify-between gap-2 px-2 sm:px-3">
          <div className="flex min-w-0 items-center gap-1">
            <button
              type="button"
              onClick={alternarSidebar}
              aria-label="Mostrar u ocultar la lista"
              className="rounded-md p-2 text-tenue hover:bg-realce hover:text-texto"
            >
              <IconoPanel />
            </button>

            <span className="text-xs text-tenue">
              {publicada ? 'Publicada' : id === null ? 'Nueva' : 'Borrador'}
            </span>

            {guardado === 'guardando' && (
              <span className="text-xs text-tenue">Guardando…</span>
            )}
            {guardado === 'guardado' && <span className="text-xs text-tenue">Guardado</span>}
            {guardado === 'error' && (
              <span className="text-xs text-red-500">No se pudo guardar</span>
            )}

            <a
              href="/estadisticas"
              target="_blank"
              rel="noreferrer"
              className="ml-1 inline-flex shrink-0 items-center gap-1 text-xs text-tenue underline underline-offset-2 hover:text-texto"
            >
              <IconoEstadisticas width={14} height={14} />
              Estadísticas
            </a>

            {publicada && slug && (
              <a
                href={`/reflexion/${slug}`}
                target="_blank"
                rel="noreferrer"
                className="hidden truncate text-xs text-tenue underline underline-offset-2 hover:text-texto sm:inline"
              >
                Ver publicada
              </a>
            )}
          </div>

          <button
            type="button"
            onClick={alternarTema}
            aria-label="Cambiar entre modo claro y oscuro"
            className="rounded-md p-2 text-tenue hover:bg-realce hover:text-texto"
          >
            <IconoSol className="hidden dark:block" />
            <IconoLuna className="dark:hidden" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto border-t border-borde px-2 py-1.5 sm:px-3">
          <button
            type="button"
            onClick={() => void pulirConIA()}
            disabled={cargandoIA || publicando}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-borde px-3 py-1.5 text-xs font-medium transition-colors hover:bg-realce disabled:opacity-50"
          >
            <IconoChispa width={15} height={15} />
            {cargandoIA ? 'Puliendo…' : 'Pulir con IA'}
          </button>

          <button
            type="button"
            onClick={() => void aprobarCambios()}
            disabled={!propuesta || aprobando || publicando}
            title={propuesta ? 'Reemplazar el borrador y guardar los copys' : 'Primero pídele una propuesta a la IA'}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-borde px-3 py-1.5 text-xs font-medium transition-colors hover:bg-realce disabled:opacity-40"
          >
            <IconoCheck width={15} height={15} />
            {aprobando ? 'Guardando…' : 'Aprobar cambios'}
          </button>

          <button
            type="button"
            onClick={abrirCompartir}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-borde px-3 py-1.5 text-xs font-medium transition-colors hover:bg-realce"
          >
            <IconoCompartir width={15} height={15} />
            Compartir
          </button>

          <button
            type="button"
            onClick={() => void publicar()}
            disabled={publicando || aprobando || cargandoIA}
            className="ml-auto inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-texto px-3 py-1.5 text-xs font-medium text-fondo transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <IconoPublicar width={15} height={15} />
            {publicando ? 'Publicando…' : 'Aprobar y Publicar'}
          </button>
        </div>
      </header>

      {(aviso || errorIA) && (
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

      <div className="relative flex min-h-0 flex-1">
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
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-borde px-3 py-2 text-sm font-medium transition-colors hover:bg-realce"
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
                    <li key={String(r.id)}>
                      <button
                        type="button"
                        onClick={() => void abrir(r)}
                        className={`w-full rounded-lg px-3 py-2.5 text-left transition-colors ${
                          activa ? 'bg-realce' : 'hover:bg-realce/60'
                        }`}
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
                            {r.content.trim() ? ` · ${r.content.trim().slice(0, 48)}` : ''}
                          </span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col overflow-hidden px-5 md:px-10">
            <input
              ref={tituloRef}
              value={titulo}
              onChange={(e) => cambiarTitulo(e.target.value)}
              onBlur={alSalir}
              placeholder="Sin título"
              aria-label="Título de la reflexión"
              className="w-full shrink-0 bg-transparent pb-3 pt-8 text-2xl font-semibold tracking-tight outline-none placeholder:text-tenue/40 md:text-3xl"
            />
            <textarea
              value={contenido}
              onChange={(e) => cambiarContenido(e.target.value)}
              onBlur={alSalir}
              placeholder="Escribe tu reflexión…"
              aria-label="Contenido de la reflexión"
              spellCheck
              className="min-h-0 w-full flex-1 resize-none bg-transparent pb-16 font-mono text-[15px] leading-7 outline-none placeholder:text-tenue/40"
            />
          </div>
        </main>

        {panelAbierto && propuesta ? (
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
            publicada={publicada}
            copias={copias}
            urlSitio={urlSitio}
            onCerrar={() => setPanelCompartir(false)}
          />
        ) : null}
      </div>
    </div>
  )
}

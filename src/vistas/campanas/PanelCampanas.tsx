'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ETIQUETAS_ESTADO,
  sePuedeEnviar,
  type EstadoCampana,
} from '@/modelos/estadoCampana'
import { renderizarMarkdown } from '@/modelos/markdown'
import { AlternarTema } from '@/vistas/navegacion/AlternarTema'
import { NavegacionPrincipal } from '@/vistas/navegacion/NavegacionPrincipal'
import {
  IconoCerrar,
  IconoCheck,
  IconoEnviar,
  IconoEscribir,
  IconoMas,
  IconoPanel,
  IconoVista,
} from '@/vistas/escribir/Iconos'
import { aCampana, upsertCampana, type Campana } from './tipos'

type EstadoGuardado = 'limpio' | 'guardando' | 'guardado' | 'error' | 'incompleto'
type Modo = 'editar' | 'vista'

interface Aviso {
  tipo: 'ok' | 'error'
  texto: string
}

interface Props {
  iniciales: Campana[]
  /** Suscriptores activos: a quienes llegará la campaña. */
  totalSuscriptores: number
  nombreSitio: string
  remitente: string
}

const DEMORA_AUTOGUARDADO = 1500
// JRL: la confirmación de envío caduda sola para que un clic viejo no dispare un envío
const DEMORA_CONFIRMACION = 10_000

const CLASE_ACCION = 'boton h-9 px-3 text-xs sm:text-sm'

const COLOR_ESTADO: Record<EstadoCampana, string> = {
  borrador: 'bg-tenue/40',
  enviando: 'bg-amber-500',
  enviada: 'bg-emerald-500',
  error: 'bg-red-500',
}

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

function fechaLarga(iso: string | null): string {
  if (!iso) return ''
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return ''
  return fecha.toLocaleString('es', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const esperar = (ms: number) => new Promise<void>((resolver) => setTimeout(resolver, ms))

export function PanelCampanas({ iniciales, totalSuscriptores, nombreSitio, remitente }: Props) {
  const primera = iniciales[0]

  const [campanas, setCampanas] = useState<Campana[]>(iniciales)
  // JRL: `actual` es la campaña abierta con los datos del servidor (estado y contadores); el texto editado vive aparte
  const [actual, setActual] = useState<Campana | null>(primera ?? null)
  const [asunto, setAsunto] = useState(primera?.asunto ?? '')
  const [contenido, setContenido] = useState(primera?.contenido ?? '')
  const [guardado, setGuardado] = useState<EstadoGuardado>('limpio')
  const [version, setVersion] = useState(0)
  const [modo, setModo] = useState<Modo>('editar')
  const [listaMovil, setListaMovil] = useState(false)
  const [listaEscritorio, setListaEscritorio] = useState(true)
  const [envioAbierto, setEnvioAbierto] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [aviso, setAviso] = useState<Aviso | null>(null)

  const idRef = useRef<string | number | null>(primera?.id ?? null)
  const datosRef = useRef({ asunto: primera?.asunto ?? '', contenido: primera?.contenido ?? '' })
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)
  const temporizadorConfirmacion = useRef<ReturnType<typeof setTimeout> | null>(null)
  const guardandoRef = useRef(false)
  const pendienteRef = useRef(false)
  const cambioPendienteRef = useRef(false)
  const cambiandoRef = useRef(false)
  const asuntoRef = useRef<HTMLInputElement>(null)

  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current)
      if (temporizadorConfirmacion.current) clearTimeout(temporizadorConfirmacion.current)
    },
    [],
  )

  useEffect(() => {
    if (!confirmando) return
    temporizadorConfirmacion.current = setTimeout(() => setConfirmando(false), DEMORA_CONFIRMACION)
    return () => {
      if (temporizadorConfirmacion.current) clearTimeout(temporizadorConfirmacion.current)
    }
  }, [confirmando])

  /** Aplica una campaña tal como la devolvió el servidor (después de guardar o de enviar). */
  const aplicar = useCallback((campana: Campana) => {
    setCampanas((prev) => upsertCampana(prev, campana))
    setActual((prev) => (prev && prev.id === campana.id ? { ...prev, ...campana } : prev))
  }, [])

  const guardar = useCallback(async function guardar(): Promise<Campana | null> {
    if (guardandoRef.current) {
      pendienteRef.current = true
      return null
    }

    const snapshot = { ...datosRef.current }

    // JRL: asunto y contenido son obligatorios; sin los dos no hay nada que guardar todavía
    if (!snapshot.asunto.trim() || !snapshot.contenido.trim()) {
      cambioPendienteRef.current = false
      setGuardado('incompleto')
      return null
    }

    guardandoRef.current = true
    cambioPendienteRef.current = false
    setGuardado('guardando')

    const esNueva = idRef.current === null
    const cuerpo = JSON.stringify({ asunto: snapshot.asunto, contenido: snapshot.contenido })

    try {
      const respuesta = await fetch(esNueva ? '/api/campaigns' : `/api/campaigns/${idRef.current}`, {
        method: esNueva ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        // JRL: si se navega al panel o a estadísticas antes del autoguardado, el guardado pendiente igual llega;
        // el navegador limita esos envíos a 64 KB, así que las campañas muy largas se guardan sin keepalive
        keepalive: cuerpo.length < 60_000,
        body: cuerpo,
      })

      if (!respuesta.ok) {
        if (respuesta.status === 401 || respuesta.status === 403) {
          setAviso({
            tipo: 'error',
            texto: 'Tu sesión venció o entraste desde otra dirección. Iniciá sesión de nuevo para guardar.',
          })
        }
        throw new Error(`No se pudo guardar (${respuesta.status})`)
      }

      const guardada = aCampana(extraerDoc(await respuesta.json()))
      if (esNueva && idRef.current === null) idRef.current = guardada.id

      // JRL: la lista muestra lo que hay en el editor aunque el usuario haya seguido escribiendo durante el guardado
      const conTexto: Campana = { ...guardada, asunto: snapshot.asunto, contenido: snapshot.contenido }
      aplicar(conTexto)
      setGuardado('guardado')
      return conTexto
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
  }, [aplicar])

  // Autoguardado silencioso: cada cambio del usuario programa un guardado a los 1,5 segundos.
  useEffect(() => {
    if (version === 0) return
    if (temporizador.current) clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => {
      void guardar()
    }, DEMORA_AUTOGUARDADO)
    return () => {
      if (temporizador.current) clearTimeout(temporizador.current)
    }
  }, [version, guardar])

  /** Espera a que termine cualquier guardado en curso. */
  async function esperarGuardado() {
    while (guardandoRef.current) await esperar(50)
  }

  /** Vacía los cambios pendientes (temporizador incluido) antes de cambiar de campaña o de enviar. */
  async function volcar() {
    if (temporizador.current) clearTimeout(temporizador.current)
    await esperarGuardado()
    if (cambioPendienteRef.current || pendienteRef.current) {
      await guardar()
      await esperarGuardado()
    }
  }

  function cambiarAsunto(valor: string) {
    datosRef.current = { ...datosRef.current, asunto: valor }
    cambioPendienteRef.current = true
    setAsunto(valor)
    setVersion((v) => v + 1)
    setConfirmando(false)
  }

  function cambiarContenido(valor: string) {
    datosRef.current = { ...datosRef.current, contenido: valor }
    cambioPendienteRef.current = true
    setContenido(valor)
    setVersion((v) => v + 1)
    setConfirmando(false)
  }

  function alSalir() {
    if (!cambioPendienteRef.current) return
    if (temporizador.current) clearTimeout(temporizador.current)
    void guardar()
  }

  async function abrir(c: Campana) {
    if (cambiandoRef.current) return
    if (actual && c.id === actual.id) {
      setListaMovil(false)
      return
    }
    cambiandoRef.current = true
    try {
      await volcar()
      idRef.current = c.id
      datosRef.current = { asunto: c.asunto, contenido: c.contenido }
      cambioPendienteRef.current = false
      setActual(c)
      setAsunto(c.asunto)
      setContenido(c.contenido)
      setAviso(null)
      setGuardado('limpio')
      setConfirmando(false)
      setEnvioAbierto(false)
      setListaMovil(false)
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
      datosRef.current = { asunto: '', contenido: '' }
      cambioPendienteRef.current = false
      setActual(null)
      setAsunto('')
      setContenido('')
      setAviso(null)
      setGuardado('limpio')
      setConfirmando(false)
      setEnvioAbierto(false)
      setListaMovil(false)
      requestAnimationFrame(() => asuntoRef.current?.focus())
    } finally {
      cambiandoRef.current = false
    }
  }

  async function enviar() {
    if (enviando) return
    if (temporizador.current) clearTimeout(temporizador.current)
    setEnviando(true)
    setAviso(null)

    try {
      // JRL: el servidor envía lo guardado; primero volcamos lo que se esté escribiendo
      await volcar()
      const id = idRef.current
      if (id === null) throw new Error('Guardá la campaña (asunto y contenido) antes de enviarla.')

      const respuesta = await fetch('/api/campaigns/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ id }),
      })

      const datos = (await respuesta.json().catch(() => null)) as {
        ok?: boolean
        error?: unknown
        campana?: unknown
      } | null
      const error = extraerError(datos)

      // JRL: aunque haya fallas, el servidor devuelve los contadores reales de lo que sí salió
      if (datos?.campana && typeof datos.campana === 'object') aplicar(aCampana(datos.campana))

      if (!respuesta.ok || !datos?.ok) {
        throw new Error(error ?? `No se pudo enviar (${respuesta.status})`)
      }
      setAviso({ tipo: 'ok', texto: 'La campaña se envió a todos los suscriptores activos.' })
    } catch (error) {
      setAviso({
        tipo: 'error',
        texto: error instanceof Error ? error.message : 'No se pudo enviar la campaña.',
      })
    } finally {
      setEnviando(false)
      setConfirmando(false)
    }
  }

  function alternarLista() {
    if (window.innerWidth < 768) setListaMovil((v) => !v)
    else setListaEscritorio((v) => !v)
  }

  const estado: EstadoCampana = actual?.estado ?? 'borrador'
  const bloqueada = enviando || estado === 'enviando'
  const puedeEnviar =
    sePuedeEnviar(estado) &&
    totalSuscriptores > 0 &&
    asunto.trim() !== '' &&
    contenido.trim() !== '' &&
    !enviando

  // JRL: los botones deshabilitados no muestran «title», así el motivo del bloqueo va como texto
  const motivoBloqueo =
    estado === 'enviando'
      ? 'La campaña se está enviando.'
      : estado === 'enviada'
        ? 'La campaña ya fue enviada.'
        : totalSuscriptores === 0
          ? 'No hay suscriptores activos: no hay a quién enviar.'
          : 'Completa el asunto y el contenido para poder enviar.'

  const htmlVista = useMemo(() => renderizarMarkdown(contenido), [contenido])

  return (
    <div className="flex h-dvh flex-col bg-fondo text-texto">
      {/* JRL: enlace para saltar la barra en teclado */}
      <a
        href="#campana-principal"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-realce focus:px-3 focus:py-2 focus:text-sm focus-visible:outline-2 focus-visible:outline-texto"
      >
        Saltar a la campaña
      </a>

      <header className="shrink-0 border-b border-borde">
        {/* JRL: misma fila de navegación que el editor; en móvil las pestañas pasan a una segunda fila */}
        <div className="flex min-h-12 flex-wrap items-center gap-x-1 gap-y-1 px-2 py-1.5 sm:px-3">
          <button
            type="button"
            onClick={alternarLista}
            aria-label="Mostrar u ocultar la lista"
            className="boton boton-ghost boton-tenue h-9 w-9 shrink-0 p-0"
          >
            <IconoPanel />
          </button>

          <NavegacionPrincipal
            activa="campanas"
            className="order-last basis-full md:order-none md:basis-auto"
          />

          <div className="ml-auto flex min-w-0 items-center gap-1">
            <p
              role="status"
              className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-xs text-tenue"
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${COLOR_ESTADO[estado]}`}
              />
              {ETIQUETAS_ESTADO[estado]}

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
              {guardado === 'incompleto' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Falta asunto o contenido para guardar</span>
                </>
              )}
            </p>
          </div>

          <AlternarTema />
        </div>

        {/* JRL: barra de acciones siempre visible: modo de edición, guardar y (en móvil) abrir el envío */}
        <div className="flex items-center gap-1.5 border-t border-borde px-2 py-1.5 sm:px-3">
          {/* JRL: en móvil los modos se muestran con ícono y el nombre aparece desde sm */}
          <div className="flex gap-1">
            <button
              type="button"
              aria-pressed={modo === 'editar'}
              onClick={() => setModo('editar')}
              className={`${CLASE_ACCION} w-9 px-0 sm:w-auto sm:px-3 ${
                modo === 'editar' ? 'boton-primario' : 'boton-ghost'
              }`}
            >
              <IconoEscribir className="sm:hidden" width={15} height={15} />
              <span className="hidden sm:inline">Escribir</span>
            </button>
            <button
              type="button"
              aria-pressed={modo === 'vista'}
              onClick={() => setModo('vista')}
              className={`${CLASE_ACCION} w-9 px-0 sm:w-auto sm:px-3 ${
                modo === 'vista' ? 'boton-primario' : 'boton-ghost'
              }`}
            >
              <IconoVista className="sm:hidden" width={15} height={15} />
              <span className="hidden sm:inline">Vista previa</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => void guardar()}
            disabled={guardado === 'guardando' || bloqueada}
            className={`${CLASE_ACCION} boton-outline ml-auto`}
          >
            Guardar
          </button>

          <button
            type="button"
            onClick={() => {
              setListaMovil(false)
              setEnvioAbierto(true)
            }}
            disabled={enviando}
            className={`${CLASE_ACCION} boton-primario lg:hidden`}
          >
            <IconoEnviar width={15} height={15} />
            Enviar…
          </button>
        </div>
      </header>

      {aviso && (
        <div
          role="status"
          className="flex shrink-0 items-center justify-between gap-3 border-b border-borde bg-realce px-4 py-2 text-xs"
        >
          <span className={aviso.tipo === 'error' ? 'text-red-500' : 'text-tenue'}>{aviso.texto}</span>
          <button
            type="button"
            onClick={() => setAviso(null)}
            className="text-tenue underline underline-offset-2 hover:text-texto"
          >
            Cerrar
          </button>
        </div>
      )}

      <div className="relative flex min-h-0 flex-1">
        <aside
          aria-label="Lista de campañas"
          className={`absolute inset-y-0 left-0 z-20 w-72 shrink-0 flex-col border-r border-borde bg-fondo shadow-xl md:static md:z-auto md:shadow-none ${
            listaMovil ? 'flex' : 'hidden'
          } ${listaEscritorio ? 'md:flex' : 'md:hidden'}`}
        >
          <div className="border-b border-borde p-3">
            <button
              type="button"
              onClick={() => void nueva()}
              className="boton boton-outline h-9 w-full text-sm"
            >
              <IconoMas width={16} height={16} />
              Nueva campaña
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {campanas.length === 0 ? (
              <p className="px-2 py-6 text-center text-xs text-tenue">
                Todavía no hay campañas. Creá la primera y escribe tu correo.
              </p>
            ) : (
              <ul className="space-y-0.5">
                {campanas.map((c) => {
                  const activa = actual?.id === c.id
                  return (
                    <li key={String(c.id)} className={activa ? 'bg-realce' : 'hover:bg-realce/60'}>
                      <button
                        type="button"
                        onClick={() => void abrir(c)}
                        className="w-full min-w-0 rounded-lg px-3 py-2.5 text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-texto"
                      >
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-sm font-medium">
                            {c.asunto.trim() || 'Sin asunto'}
                          </span>
                          <span className="shrink-0 text-[11px] text-tenue">
                            {fechaLista(c.enviadaAt ?? c.updatedAt)}
                          </span>
                        </span>
                        <span className="mt-0.5 flex items-center gap-1.5 text-xs text-tenue">
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${COLOR_ESTADO[c.estado]}`}
                          />
                          <span className="truncate">
                            {ETIQUETAS_ESTADO[c.estado]}
                            {c.totalDestinatarios > 0 &&
                              ` · ${c.totalEnviados}/${c.totalDestinatarios} enviados`}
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

        <main id="campana-principal" tabIndex={-1} className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col overflow-hidden px-5 md:px-10">
            <input
              ref={asuntoRef}
              value={asunto}
              onChange={(e) => cambiarAsunto(e.target.value)}
              onBlur={alSalir}
              placeholder="Asunto del correo"
              aria-label="Asunto de la campaña"
              readOnly={bloqueada}
              className="w-full shrink-0 bg-transparent pb-3 pt-8 text-2xl font-semibold tracking-tight outline-none placeholder:text-tenue/40 md:text-3xl"
            />

            {modo === 'editar' ? (
              <textarea
                value={contenido}
                onChange={(e) => cambiarContenido(e.target.value)}
                onBlur={alSalir}
                placeholder="Escribe la campaña en Markdown…"
                aria-label="Contenido de la campaña (Markdown)"
                spellCheck
                readOnly={bloqueada}
                className="min-h-0 w-full flex-1 resize-none bg-transparent pb-16 font-mono text-[15px] leading-7 outline-none placeholder:text-tenue/40"
              />
            ) : (
              <div className="min-h-0 flex-1 overflow-y-auto pb-16">
                <article className="rounded-xl border border-borde p-6 md:p-8">
                  <p className="mb-3 text-[11px] font-medium uppercase tracking-wider text-tenue">
                    Vista previa del correo
                  </p>
                  <h2 className="text-2xl font-semibold tracking-tight md:text-[28px]">
                    {asunto.trim() || 'Sin asunto'}
                  </h2>
                  {contenido.trim() ? (
                    <div
                      className="markdown mt-4 text-[17px] leading-[1.7]"
                      dangerouslySetInnerHTML={{ __html: htmlVista }}
                    />
                  ) : (
                    <p className="mt-4 text-[15px] text-tenue">Todavía no hay contenido que mostrar.</p>
                  )}
                  <p className="mt-8 border-t border-borde pt-6 text-xs leading-5 text-tenue">
                    Recibes este correo porque te suscribiste{nombreSitio ? ` a ${nombreSitio}` : ''}.
                  </p>
                </article>
              </div>
            )}
          </div>
        </main>

        <aside
          aria-label="Envío de la campaña"
          className={`w-full flex-col border-l border-borde bg-superficie lg:static lg:z-auto lg:flex lg:w-[340px] lg:shrink-0 ${
            envioAbierto ? 'absolute inset-0 z-30 flex' : 'hidden'
          }`}
        >
          <div className="flex h-12 shrink-0 items-center justify-between border-b border-borde px-4">
            <p className="text-sm font-medium">Envío</p>
            <button
              type="button"
              onClick={() => setEnvioAbierto(false)}
              aria-label="Cerrar envío"
              className="boton boton-ghost boton-tenue h-8 w-8 shrink-0 p-0 lg:hidden"
            >
              <IconoCerrar />
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
            <section>
              <h2 className="mb-2 text-xs font-medium uppercase tracking-wider text-tenue">Resumen</h2>
              <dl className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-borde bg-fondo p-3">
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-tenue">
                    Estado
                  </dt>
                  <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium">
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${COLOR_ESTADO[estado]}`}
                    />
                    {ETIQUETAS_ESTADO[estado]}
                  </dd>
                </div>
                <div className="rounded-xl border border-borde bg-fondo p-3">
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-tenue">
                    Destinatarios
                  </dt>
                  <dd className="mt-1 text-sm font-medium tabular-nums">
                    {totalSuscriptores}
                    <span className="font-normal text-tenue"> activos</span>
                  </dd>
                </div>
                <div className="rounded-xl border border-borde bg-fondo p-3">
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-tenue">Enviados</dt>
                  <dd className="mt-1 text-sm font-medium tabular-nums">{actual?.totalEnviados ?? 0}</dd>
                </div>
                <div className="rounded-xl border border-borde bg-fondo p-3">
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-tenue">Fallidos</dt>
                  <dd className="mt-1 text-sm font-medium tabular-nums">{actual?.totalFallidos ?? 0}</dd>
                </div>
              </dl>
              {actual?.enviadaAt && (
                <p className="mt-2 text-xs text-tenue">Último envío: {fechaLarga(actual.enviadaAt)}</p>
              )}
            </section>

            <section>
              <h2 className="mb-2 text-xs font-medium uppercase tracking-wider text-tenue">Remitente</h2>
              <p className="break-words rounded-xl border border-borde bg-fondo p-3 font-mono text-[13px] leading-6">
                {remitente}
              </p>
              <p className="mt-2 text-xs leading-5 text-tenue">
                Requiere <span className="font-mono">RESEND_API_KEY</span> en el servidor y un dominio
                verificado en Resend. Para enviar a muchos suscriptores hace falta un plan de pago de
                Resend (el gratuito envía 100 correos por día).
              </p>
            </section>

            {estado === 'error' && actual?.errorEnvio && (
              <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/5 p-3 text-xs leading-5 text-red-500">
                {actual.errorEnvio}
              </p>
            )}

            {estado === 'error' && (
              <p className="text-xs leading-5 text-tenue">
                Podés volver a enviarla, pero quienes ya la recibieron la recibirán otra vez.
              </p>
            )}

            {estado === 'enviada' && (
              <p className="text-xs leading-5 text-tenue">
                Ya fue enviada. Para volver a enviar el mismo contenido, creá una campaña nueva.
              </p>
            )}

            {estado === 'enviando' && (
              <p className="flex items-center gap-2 text-xs text-tenue">
                <span
                  aria-hidden="true"
                  className="h-3 w-3 shrink-0 rounded-full border border-tenue border-t-transparent motion-safe:animate-spin"
                />
                Enviando… no cierres esta pestaña: el resultado aparece acá al terminar.
              </p>
            )}
          </div>

          <div className="shrink-0 space-y-2 border-t border-borde p-3">
            {confirmando ? (
              <>
                <p className="text-xs leading-5 text-tenue">
                  Se enviará a los {totalSuscriptores} suscriptores activos. No se puede deshacer.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void enviar()}
                    disabled={enviando}
                    className="boton boton-primario h-10 flex-1 px-3 text-sm"
                  >
                    {enviando ? (
                      <span
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-current border-t-transparent motion-safe:animate-spin"
                      />
                    ) : (
                      <IconoEnviar width={16} height={16} />
                    )}
                    {enviando ? 'Enviando…' : `Confirmar envío a ${totalSuscriptores}`}
                  </button>
                  {!enviando && (
                    <button
                      type="button"
                      onClick={() => setConfirmando(false)}
                      className="boton boton-outline h-10 px-3 text-sm"
                    >
                      Cancelar
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmando(true)}
                  disabled={!puedeEnviar}
                  className="boton boton-primario h-10 w-full px-4 text-sm"
                >
                  <IconoEnviar width={16} height={16} />
                  {`Enviar a ${totalSuscriptores} ${totalSuscriptores === 1 ? 'suscriptor' : 'suscriptores'}`}
                </button>
                {!puedeEnviar && (
                  <p className="text-center text-xs text-tenue">{motivoBloqueo}</p>
                )}
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}

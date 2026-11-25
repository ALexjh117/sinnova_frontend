import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import {
  CalendarBlank,
  CaretRight,
  Handshake,
  IdentificationCard,
  MagnifyingGlass,
  ShieldCheck,
  SignIn,
} from '@phosphor-icons/react'
import { Link, useSearchParams } from 'react-router-dom'
import { SindesenaLogo, SinovaWordmark } from '@/components/brand/BrandMarks'
import fabrica from '@/assets/brand/logo-fabrica-oscuro.png'
import asamblea from '@/assets/landing/hero-asamblea.jpg'
import { api, downloadFile, errorMessage } from '@/lib/api'
import { formatFecha } from '@/lib/fecha'
import {
  TIPOS_DOCUMENTO,
  type Constancia,
  type Data,
  type EventoResumen,
  type OpcionConstancia,
} from '@/types/account'

const NOMBRES_DOCUMENTO: Record<(typeof TIPOS_DOCUMENTO)[number], string> = {
  CC: 'Cédula de ciudadanía',
  CE: 'Cédula de extranjería',
  PA: 'Pasaporte',
  PPT: 'Permiso por protección temporal',
}

const campo =
  'min-h-12 w-full rounded-full border border-neutral-200 bg-white px-4 text-base font-medium text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-red-sinova/50 focus:ring-4 focus:ring-red-sinova/10'

export default function ConstanciaPublica({ modo = 'generar' }: { modo?: 'generar' | 'verificar' }) {
  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-[#f3f6fb] text-neutral-950">
      <Fondo />
      <header className="relative z-20 border-b border-neutral-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:flex-nowrap sm:px-6">
          <Link to="/" className="shrink-0">
            <SinovaWordmark size="sm" />
          </Link>
          <span className="hidden h-10 w-px bg-neutral-200 sm:block" aria-hidden="true" />
          <div className="order-3 flex w-full items-center justify-center gap-3 sm:order-none sm:w-auto sm:flex-1">
            <img src={fabrica} alt="Fábrica de Software" className="h-9 w-auto max-w-[42%] object-contain sm:h-11 sm:max-w-none" />
            <span className="h-8 w-px bg-neutral-200" aria-hidden="true" />
            <SindesenaLogo className="h-10 max-w-[48%] sm:h-12 sm:max-w-none" />
          </div>
          <Link
            to="/iniciar-sesion"
            className="ml-auto inline-flex min-h-11 touch-manipulation items-center gap-2 rounded-full border border-neutral-200 bg-white py-1.5 pr-4 pl-1.5 text-sm font-bold text-neutral-800 shadow-[0_8px_18px_rgba(15,23,42,0.05)] select-none"
          >
            <span className="grid size-8 place-items-center rounded-full border border-neutral-200 text-neutral-700">
              <SignIn size={15} weight="bold" />
            </span>
            Iniciar sesión
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 pt-8 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:px-6 sm:pt-12">
        <div className="relative">
          <div className="max-w-3xl pr-0 sm:pr-44 lg:pr-56">
            <p className="inline-flex items-center gap-2 rounded-full bg-red-sinova px-3.5 py-1.5 text-sm font-bold text-white shadow-[0_8px_18px_rgba(225,6,19,0.28)]">
              <IdentificationCard size={16} weight="fill" />
              Constancias y eventos
            </p>
            <h1 className="mt-5 text-4xl font-black tracking-tight text-neutral-950 sm:text-6xl">
              Mi <span className="text-red-sinova">constancia</span>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed font-medium text-neutral-700">
              {modo === 'verificar'
                ? 'Escribe el código que aparece en la constancia para confirmar que sigue vigente.'
                : 'Escribe el documento con el que registraste la asistencia. Si estuviste en más de un evento, elige cuál constancia descargar.'}
            </p>
            <span className="mt-4 block h-1 w-16 rounded-full bg-red-sinova" />
          </div>
          <DocumentoIlustracion />
        </div>
        <div className="relative z-10 mt-8">{modo === 'verificar' ? <Verificar /> : <Generar />}</div>
        <Confianza />
      </main>
    </div>
  )
}

function Generar() {
  const [params] = useSearchParams()
  const eventoId = params.get('evento') ?? ''
  const [evento, setEvento] = useState<EventoResumen | null>(null)
  const [tipoDocumento, setTipoDocumento] = useState<(typeof TIPOS_DOCUMENTO)[number] | ''>('')
  const [numeroDocumento, setNumeroDocumento] = useState('')
  const [opciones, setOpciones] = useState<OpcionConstancia[]>([])
  const [constancia, setConstancia] = useState<Constancia | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (!eventoId) {
      setEvento(null)
      return
    }

    let active = true
    api<Data<EventoResumen>>(`/api/v1/certificados/eventos/${eventoId}`)
      .then((body) => {
        if (active) setEvento(body.data)
      })
      .catch((cause: unknown) => {
        if (active) setError(errorMessage(cause, 'Ese evento no está disponible'))
      })

    return () => {
      active = false
    }
  }, [eventoId])

  async function emitir(idEvento: number, tipo: string, numero: string) {
    const body = await api<Data<Constancia>>('/api/v1/certificados/generar', {
      method: 'POST',
      body: JSON.stringify({
        idEvento,
        tipoDocumento: tipo,
        numeroDocumento: numero,
      }),
    })
    setOpciones([])
    setConstancia(body.data)
  }

  async function buscar(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setConstancia(null)
    setOpciones([])
    setPending(true)
    const numero = numeroDocumento.trim()

    try {
      if (!tipoDocumento) return
      if (eventoId) {
        await emitir(Number(eventoId), tipoDocumento, numero)
        return
      }

      const body = await api<Data<OpcionConstancia[]>>('/api/v1/certificados/opciones', {
        method: 'POST',
        body: JSON.stringify({ tipoDocumento, numeroDocumento: numero }),
      })

      if (body.data.length === 0) {
        setError('No hay asistencia registrada con ese documento')
        return
      }

      if (body.data.length === 1 && body.data[0].estadoConstancia !== 'anulado') {
        await emitir(body.data[0].idEvento, tipoDocumento, numero)
        return
      }

      setOpciones(body.data)
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudo generar la constancia'))
    } finally {
      setPending(false)
    }
  }

  async function elegir(opcion: OpcionConstancia) {
    if (!tipoDocumento) return
    setError(null)
    setPending(true)

    try {
      await emitir(opcion.idEvento, tipoDocumento, numeroDocumento.trim())
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudo generar la constancia'))
    } finally {
      setPending(false)
    }
  }

  return (
    <Tarjeta
      titulo="Documento"
      detalle="Selecciona el tipo de documento y escribe el número."
    >
      <form className="mt-6" onSubmit={buscar}>
        {eventoId ? (
          <p className="mb-4 rounded-2xl bg-neutral-50 px-4 py-3 text-sm font-semibold text-neutral-800">
            {evento ? `${evento.nombre} · ${formatFecha(evento.fecha)}` : 'Cargando el evento del enlace…'}
          </p>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm font-bold text-neutral-800">
              Tipo de documento <span className="text-red-sinova">*</span>
            </span>
            <select
              required
              value={tipoDocumento}
              onChange={(event) => setTipoDocumento(event.target.value as (typeof TIPOS_DOCUMENTO)[number])}
              className={campo}
            >
              <option value="">Selecciona un tipo de documento</option>
              {TIPOS_DOCUMENTO.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {NOMBRES_DOCUMENTO[tipo]}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-bold text-neutral-800">
              Número de documento <span className="text-red-sinova">*</span>
            </span>
            <span className="relative block">
              <IdentificationCard
                size={18}
                weight="fill"
                className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-neutral-400"
              />
              <input
                required
                inputMode="numeric"
                autoComplete="off"
                placeholder="Ingresa tu número de documento"
                value={numeroDocumento}
                onChange={(event) => setNumeroDocumento(event.target.value)}
                className={`${campo} pl-11`}
              />
            </span>
          </label>
        </div>
        <button
          type="submit"
          disabled={pending}
          className="mt-5 inline-flex min-h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-full bg-red-sinova px-5 text-base font-bold text-white shadow-[0_10px_24px_rgba(225,6,19,0.28)] select-none active:scale-[0.98] disabled:opacity-60"
        >
          <MagnifyingGlass size={18} weight="bold" />
          {pending ? 'Buscando…' : eventoId ? 'Generar constancia' : 'Buscar mis eventos'}
          <span className="ml-auto grid size-7 place-items-center rounded-full bg-white/15">
            <CaretRight size={16} weight="bold" />
          </span>
        </button>
      </form>
      <p className="mt-4 text-center text-sm font-semibold text-neutral-600">
        <Link to="/constancia/verificar" className="underline-offset-2 hover:underline">
          Ya tengo el código
        </Link>
      </p>
      {error && <Aviso texto={error} />}
      {opciones.length > 0 && (
        <ul className="mt-5 space-y-2">
          {opciones.map((opcion) => (
            <li key={opcion.idEvento} className="rounded-2xl bg-neutral-50 px-4 py-3">
              <p className="font-extrabold">{opcion.nombre}</p>
              <p className="mt-1 text-sm font-medium text-neutral-600">
                {formatFecha(opcion.fecha)}
                {opcion.lugar ? ` · ${opcion.lugar}` : ''}
              </p>
              {opcion.estadoConstancia === 'anulado' ? (
                <p className="mt-3 text-sm font-semibold text-red-700">Esta constancia fue anulada.</p>
              ) : (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => void elegir(opcion)}
                  className="mt-3 inline-flex min-h-11 touch-manipulation items-center rounded-full bg-neutral-950 px-4 text-sm font-bold text-white select-none disabled:opacity-60"
                >
                  Generar constancia
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {constancia && <Resultado constancia={constancia} onError={setError} />}
    </Tarjeta>
  )
}

function Verificar() {
  const [codigo, setCodigo] = useState('')
  const [constancia, setConstancia] = useState<Constancia | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function consultar(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setConstancia(null)
    setPending(true)

    try {
      const body = await api<Data<Constancia>>(`/api/v1/certificados/${encodeURIComponent(codigo.trim())}`)
      setConstancia(body.data)
    } catch (cause) {
      setError(errorMessage(cause, 'No se encontró esa constancia'))
    } finally {
      setPending(false)
    }
  }

  return (
    <Tarjeta titulo="Código" detalle="Está en la parte de abajo de la constancia, junto al folio.">
      <form className="mt-6" onSubmit={consultar}>
        <label className="block">
          <span className="mb-2 block text-sm font-bold text-neutral-800">
            Código de verificación <span className="text-red-sinova">*</span>
          </span>
          <input
            required
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Pega el código"
            value={codigo}
            onChange={(event) => setCodigo(event.target.value)}
            className={campo}
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="mt-5 inline-flex min-h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-full bg-red-sinova px-5 text-base font-bold text-white shadow-[0_10px_24px_rgba(225,6,19,0.28)] select-none active:scale-[0.98] disabled:opacity-60"
        >
          {pending ? 'Verificando…' : 'Verificar'}
        </button>
      </form>
      <p className="mt-4 text-center text-sm font-semibold text-neutral-600">
        <Link to="/constancia" className="underline-offset-2 hover:underline">
          Buscar por documento
        </Link>
      </p>
      {error && <Aviso texto={error} />}
      {constancia && (
        <section className="mt-5 rounded-2xl bg-neutral-50 px-4 py-4">
          <p className="text-lg font-extrabold">{constancia.persona?.fullName}</p>
          <p className="mt-1 text-sm font-medium text-neutral-600">
            {constancia.evento?.nombre}. Folio {constancia.folio}.
          </p>
          <p className="mt-1 text-sm font-semibold">{constancia.estado === 'emitido' ? 'Vigente' : 'Anulada'}</p>
          {constancia.estado === 'emitido' && <Descarga constancia={constancia} onError={setError} />}
        </section>
      )}
    </Tarjeta>
  )
}

function Resultado({
  constancia,
  onError,
}: {
  constancia: Constancia
  onError: (mensaje: string) => void
}) {
  return (
    <section className="mt-5 rounded-2xl bg-neutral-50 px-4 py-4">
      <p className="text-lg font-extrabold">{constancia.persona?.fullName}</p>
      <p className="mt-1 text-sm font-medium text-neutral-600">
        {constancia.evento?.nombre}. Folio {constancia.folio}.
      </p>
      <p className="mt-1 text-sm font-semibold break-all">Código {constancia.codigoVerificacion}</p>
      <Descarga constancia={constancia} onError={onError} />
    </section>
  )
}

function Descarga({
  constancia,
  onError,
}: {
  constancia: Constancia
  onError: (mensaje: string) => void
}) {
  return (
    <button
      type="button"
      onClick={() =>
        downloadFile(
          `/api/v1/certificados/${constancia.codigoVerificacion}/descarga`,
          `constancia-${constancia.folio}.pdf`,
        ).catch((cause: unknown) => onError(errorMessage(cause, 'No se pudo descargar el PDF')))
      }
      className="mt-4 inline-flex min-h-11 w-full touch-manipulation items-center justify-center rounded-full bg-neutral-950 px-4 text-sm font-bold text-white select-none"
    >
      Descargar PDF
    </button>
  )
}

function Tarjeta({
  titulo,
  detalle,
  children,
}: {
  titulo: string
  detalle: string
  children: ReactNode
}) {
  return (
    <section className="rounded-[28px] bg-white p-5 shadow-[0_18px_50px_rgba(15,23,42,0.08)] sm:p-8">
      <div className="flex items-center gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#102848] text-white">
          <IdentificationCard size={22} weight="fill" />
        </span>
        <div>
          <h2 className="text-xl font-extrabold tracking-tight">{titulo}</h2>
          <p className="text-sm font-medium text-neutral-600">{detalle}</p>
        </div>
      </div>
      {children}
    </section>
  )
}

function Confianza() {
  const puntos = [
    { icon: ShieldCheck, titulo: 'Información segura', detalle: 'Tus datos están protegidos' },
    { icon: CalendarBlank, titulo: 'Gestión eficiente', detalle: 'Accede a tus constancias fácilmente' },
    { icon: Handshake, titulo: 'Compromiso sindical', detalle: 'Siempre contigo' },
  ]

  return (
    <ul className="mx-auto mt-14 flex max-w-4xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-center sm:divide-x sm:divide-neutral-300">
      {puntos.map(({ icon: Icon, titulo, detalle }) => (
        <li key={titulo} className="flex items-center gap-3 sm:px-8">
          <Icon size={30} weight="duotone" className="shrink-0 text-[#102848]" />
          <span>
            <strong className="block text-sm font-extrabold">{titulo}</strong>
            <span className="text-sm font-medium text-neutral-600">{detalle}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

function DocumentoIlustracion() {
  return (
    <div className="pointer-events-none absolute top-0 right-0 hidden w-44 sm:block lg:w-56" aria-hidden="true">
      <svg viewBox="0 0 220 230" className="h-auto w-full drop-shadow-[0_16px_28px_rgba(15,23,42,0.14)]">
        <g transform="rotate(-8 110 110)">
          <rect x="36" y="28" width="132" height="164" rx="18" fill="#fff" stroke="#E6EDF6" />
          <rect x="56" y="58" width="92" height="12" rx="6" fill="#C9D7EA" />
          <rect x="56" y="82" width="74" height="12" rx="6" fill="#E4EBF5" />
          <rect x="56" y="106" width="82" height="12" rx="6" fill="#E4EBF5" />
        </g>
        <circle cx="154" cy="156" r="30" fill="#E10613" />
        <path d="M154 141l3.4 7.6 8.2.8-6.2 5.5 1.8 8.1-7.2-4.2-7.2 4.2 1.8-8.1-6.2-5.5 8.2-.8Z" fill="#fff" />
        <path d="M138 176l-16 40 18-10 6 16 8-46Z" fill="#E10613" />
        <path d="M170 176l22 34-8 6-20-28Z" fill="#B90C10" />
      </svg>
      <span className="absolute top-3 right-1 h-2.5 w-8 rotate-[18deg] rounded-full bg-red-sinova" />
      <span className="absolute top-8 right-0 h-2.5 w-5 rotate-[18deg] rounded-full bg-red-sinova/80" />
    </div>
  )
}

function Fondo() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <img
        src={asamblea}
        alt=""
        className="absolute top-16 left-1/2 h-[380px] w-[min(920px,100%)] -translate-x-1/2 object-cover object-[72%_center] opacity-[0.16] grayscale"
      />
      <div className="absolute top-16 left-1/2 h-[380px] w-[min(920px,100%)] -translate-x-1/2 bg-gradient-to-b from-white/30 via-[#f3f6fb]/55 to-[#f3f6fb]" />
      <div className="absolute top-16 left-1/2 h-[380px] w-[min(920px,100%)] -translate-x-1/2 bg-gradient-to-r from-[#f3f6fb] via-transparent to-[#f3f6fb]" />
      <svg className="absolute top-0 left-0 h-24 w-36 sm:h-44 sm:w-64" viewBox="0 0 240 170">
        <path fill="#E10613" d="M0 0h150L0 108Z" />
        <path fill="#102848" d="M0 22h96L0 128Z" />
        <path fill="#fff" d="M0 0h46L0 36Z" />
      </svg>
      <svg className="absolute right-0 bottom-0 h-40 w-56 sm:h-56 sm:w-80" viewBox="0 0 280 210">
        <path fill="#E10613" d="M280 210H110l170-128Z" />
        <path fill="#102848" d="M280 168H176l104-86Z" />
        <path fill="#fff" d="M280 210h-40l40-32Z" />
      </svg>
    </div>
  )
}

function Aviso({ texto }: { texto: string }) {
  return (
    <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700" role="alert">
      {texto}
    </p>
  )
}

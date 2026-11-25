import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SindesenaLogo, SinovaWordmark } from '@/components/brand/BrandMarks'
import fabrica from '@/assets/brand/logo-fabrica-oscuro.png'
import { api, downloadFile, errorMessage } from '@/lib/api'
import { formatFecha } from '@/lib/fecha'
import {
  TIPOS_DOCUMENTO,
  type Constancia,
  type Data,
  type EventoResumen,
  type OpcionConstancia,
} from '@/types/account'

const campo =
  'w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2.5 text-sm font-medium outline-none focus:border-red-sinova/40 focus:bg-white'

export default function ConstanciaPublica({ modo = 'generar' }: { modo?: 'generar' | 'verificar' }) {
  return (
    <div className="min-h-dvh bg-[#f7f2f3] text-neutral-900">
      <header className="mx-auto flex max-w-lg items-center justify-between gap-3 px-5 py-5">
        <Link to="/" className="flex items-center gap-2">
          <img src={fabrica} alt="Fábrica de Software" className="h-8 w-auto" />
          <SindesenaLogo className="h-9" />
        </Link>
        <Link to="/iniciar-sesion" className="text-sm font-bold text-red-sinova">
          Iniciar sesión
        </Link>
      </header>

      <main className="mx-auto max-w-lg px-5 pb-16">
        <SinovaWordmark size="sm" />
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight">Mi constancia</h1>
        <div className="mt-4 flex gap-2">
          <Tab to="/constancia" activo={modo === 'generar'}>
            Por documento
          </Tab>
          <Tab to="/constancia/verificar" activo={modo === 'verificar'}>
            Tengo el código
          </Tab>
        </div>
        {modo === 'verificar' ? <Verificar /> : <Generar />}
      </main>
    </div>
  )
}

function Generar() {
  const [params] = useSearchParams()
  const eventoId = params.get('evento') ?? ''
  const [evento, setEvento] = useState<EventoResumen | null>(null)
  const [tipoDocumento, setTipoDocumento] = useState<(typeof TIPOS_DOCUMENTO)[number]>('CC')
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
    <>
      <p className="mt-4 text-sm leading-relaxed text-neutral-600">
        Escribe el documento con el que registraste la asistencia. Si estuviste en más de un evento, eliges cuál constancia descargar.
      </p>

      <form className="mt-6 space-y-4 rounded-2xl bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.06)]" onSubmit={buscar}>
        {eventoId ? (
          <p className="rounded-xl bg-neutral-50 px-3 py-3 text-sm font-semibold text-neutral-800">
            {evento ? `${evento.nombre} · ${formatFecha(evento.fecha)}` : 'Cargando el evento del enlace…'}
          </p>
        ) : null}
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Tipo de documento</span>
          <select
            value={tipoDocumento}
            onChange={(event) => setTipoDocumento(event.target.value as (typeof TIPOS_DOCUMENTO)[number])}
            className={campo}
          >
            {TIPOS_DOCUMENTO.map((tipo) => (
              <option key={tipo}>{tipo}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Número de documento</span>
          <input
            required
            value={numeroDocumento}
            onChange={(event) => setNumeroDocumento(event.target.value)}
            className={campo}
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex w-full items-center justify-center rounded-full bg-red-sinova px-4 py-3 text-sm font-bold text-white disabled:opacity-60"
        >
          {pending ? 'Buscando…' : eventoId ? 'Generar constancia' : 'Buscar mis eventos'}
        </button>
      </form>

      {error && <Aviso texto={error} />}

      {opciones.length > 0 && (
        <ul className="mt-4 space-y-2">
          {opciones.map((opcion) => (
            <li key={opcion.idEvento} className="rounded-2xl bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
              <p className="font-extrabold">{opcion.nombre}</p>
              <p className="mt-1 text-sm font-medium text-neutral-500">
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
                  className="mt-3 inline-flex rounded-full bg-neutral-950 px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
                >
                  Generar constancia
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {constancia && <Resultado constancia={constancia} onError={setError} />}
    </>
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
    <>
      <p className="mt-4 text-sm leading-relaxed text-neutral-600">
        Escribe el código que aparece en la constancia para ver si sigue vigente.
      </p>
      <form className="mt-6 space-y-4 rounded-2xl bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.06)]" onSubmit={consultar}>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Código</span>
          <input required value={codigo} onChange={(event) => setCodigo(event.target.value)} className={campo} />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex w-full items-center justify-center rounded-full bg-red-sinova px-4 py-3 text-sm font-bold text-white disabled:opacity-60"
        >
          {pending ? 'Verificando…' : 'Verificar'}
        </button>
      </form>
      {error && <Aviso texto={error} />}
      {constancia && (
        <section className="mt-4 space-y-2 rounded-2xl bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
          <p className="text-lg font-extrabold">{constancia.persona?.fullName}</p>
          <p className="text-sm font-medium text-neutral-600">
            {constancia.evento?.nombre}. Folio {constancia.folio}.
          </p>
          <p className="text-sm font-semibold">{constancia.estado === 'emitido' ? 'Vigente' : 'Anulada'}</p>
          {constancia.estado === 'emitido' && <Descarga constancia={constancia} onError={setError} />}
        </section>
      )}
    </>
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
    <section className="mt-4 space-y-3 rounded-2xl bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
      <p className="text-lg font-extrabold">{constancia.persona?.fullName}</p>
      <p className="text-sm font-medium text-neutral-600">
        {constancia.evento?.nombre}. Folio {constancia.folio}.
      </p>
      <p className="text-sm font-semibold break-all">Código {constancia.codigoVerificacion}</p>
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
      className="inline-flex w-full items-center justify-center rounded-full bg-neutral-950 px-4 py-3 text-sm font-bold text-white"
    >
      Descargar PDF
    </button>
  )
}

function Tab({ to, activo, children }: { to: string; activo: boolean; children: string }) {
  return (
    <Link
      to={to}
      className={
        activo
          ? 'rounded-full bg-neutral-950 px-4 py-2 text-sm font-bold text-white'
          : 'rounded-full bg-white px-4 py-2 text-sm font-bold text-neutral-700'
      }
    >
      {children}
    </Link>
  )
}

function Aviso({ texto }: { texto: string }) {
  return (
    <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700" role="alert">
      {texto}
    </p>
  )
}

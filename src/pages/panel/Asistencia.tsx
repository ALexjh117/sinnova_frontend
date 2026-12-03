import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { CheckCircle, FileXls } from '@phosphor-icons/react'
import Swal from 'sweetalert2'
import { useSearchParams } from 'react-router-dom'
import { BotonPuerta, Puerta } from '@/components/panel/Puerta'
import {
  DataTable,
  Field,
  GhostButton,
  Notice,
  PrimaryButton,
  SelectInput,
  Td,
  TextInput,
} from '@/components/panel/ui'
import { ApiError, api, collectPages, downloadFile, errorMessage, type LecturaCodigo } from '@/lib/api'
import { formatFecha, formatHora } from '@/lib/fecha'
import { descargarExcelAsistencia } from '@/lib/reporte_asistencia'
import { useSession } from '@/lib/session'
import { TIPOS_DOCUMENTO, type Asistencia, type Data, type Evento, type Page } from '@/types/account'

export default function Asistencia() {
  const { token } = useSession()
  const [params, setParams] = useSearchParams()
  const eventoId = params.get('evento') ?? ''
  const inputRef = useRef<HTMLInputElement>(null)
  const envioRef = useRef(false)
  const esperaRef = useRef(0)
  const marcaRef = useRef(0)
  const previoRef = useRef('')
  const [eventos, setEventos] = useState<Evento[]>([])
  const [lista, setLista] = useState<Asistencia[]>([])
  const [lectura, setLectura] = useState('')
  const [manual, setManual] = useState({
    tipoDocumento: 'CC',
    numeroDocumento: '',
  })
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [manualOpen, setManualOpen] = useState(false)
  const [ultima, setUltima] = useState<Asistencia | null>(null)
  const [puertaAbierta, setPuertaAbierta] = useState(false)
  const [facing, setFacing] = useState<'environment' | 'user'>('environment')
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [exporting, setExporting] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [codigoLibre, setCodigoLibre] = useState<LecturaCodigo | null>(null)
  const [vinculo, setVinculo] = useState({
    tipoDocumento: 'CC',
    numeroDocumento: '',
  })

  useEffect(() => {
    if (!aviso) return
    const id = window.setTimeout(() => setAviso(null), 2200)
    return () => window.clearTimeout(id)
  }, [aviso])

  useEffect(() => {
    if (!token) return
    collectPages<Evento>('/api/v1/eventos?estado=en_curso', token)
      .then(setEventos)
      .catch((cause: unknown) => setError(errorMessage(cause, 'No se pudieron cargar los eventos')))
  }, [token])

  useEffect(() => {
    if (!eventoId && eventos.length === 1) {
      setParams({ evento: String(eventos[0].id) })
    }
  }, [eventoId, eventos, setParams])

  useEffect(() => {
    if (!eventoId || puertaAbierta || codigoLibre || manualOpen) return
    inputRef.current?.focus()
  }, [eventoId, puertaAbierta, codigoLibre, manualOpen])

  useEffect(() => () => window.clearTimeout(esperaRef.current), [])

  useEffect(() => {
    if (!token || !eventoId) {
      setLista([])
      setTotal(0)
      setLastPage(1)
      return
    }

    api<Page<Asistencia>>(`/api/v1/eventos/${eventoId}/asistencias?page=${page}&perPage=10`, { token })
      .then((body) => {
        setLista(body.data)
        setTotal(body.metadata.total)
        setLastPage(body.metadata.lastPage)
      })
      .catch((cause: unknown) => setError(errorMessage(cause, 'No se pudo cargar la asistencia')))
  }, [token, eventoId, ok, page])

  async function registrar(body: Record<string, string>) {
    if (!token || !eventoId) return
    setBusy(true)
    setError(null)
    setOk(null)

    try {
      const response = await api<Data<Asistencia>>(`/api/v1/eventos/${eventoId}/asistencias`, {
        method: 'POST',
        token,
        body: JSON.stringify(body),
      })
      setUltima(response.data)
      setTotal((value) => value + 1)
      setPage(1)
      setAviso(response.data.persona?.fullName ?? 'La entrada quedó guardada')
      const codigo = response.data.constancia?.codigoVerificacion
      setOk(
        codigo
          ? `Registrado: ${response.data.persona?.fullName ?? 'asistencia'}. Código ${codigo}`
          : `Registrado: ${response.data.persona?.fullName ?? 'asistencia'}`,
      )
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === 'E_CODIGO_SIN_USUARIO') {
        setCodigoLibre(
          cause.lectura ?? {
            formato: 'DESCONOCIDO',
            contenido: String(body.lecturaCruda ?? ''),
            visible: String(body.lecturaCruda ?? ''),
          },
        )
        setManualOpen(false)
      }
      setError(errorMessage(cause, 'No se pudo registrar la asistencia'))
    } finally {
      setBusy(false)
      inputRef.current?.focus()
    }
  }

  function valorDelLector(desdeDom?: string) {
    const dom = desdeDom ?? ''
    return dom.length >= previoRef.current.length ? dom : previoRef.current
  }

  function enviarLectura(raw: string) {
    const lecturaCruda = sinPuntoDeLector(raw)
    if (!lecturaCruda || envioRef.current) return
    envioRef.current = true
    window.clearTimeout(esperaRef.current)
    previoRef.current = ''
    setLectura('')
    if (inputRef.current) inputRef.current.value = ''
    void registrar({ metodo: 'codigo_barras', lecturaCruda }).finally(() => {
      envioRef.current = false
    })
  }

  function porCodigo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    window.clearTimeout(esperaRef.current)
    const campo = event.currentTarget.querySelector('input')
    enviarLectura(valorDelLector(campo?.value))
  }

  function alEscribir(event: ChangeEvent<HTMLInputElement>) {
    const valor = event.target.value
    const ahora = performance.now()
    const salto = valor.length - previoRef.current.length
    const rapido = salto >= 4 || (previoRef.current.length > 0 && ahora - marcaRef.current < 80)
    marcaRef.current = ahora
    previoRef.current = valor
    setLectura(valor)
    window.clearTimeout(esperaRef.current)
    if (!rapido || !/\.\s*$/.test(valor) || sinPuntoDeLector(valor).length < 4) return
    esperaRef.current = window.setTimeout(() => {
      const actual = valorDelLector(inputRef.current?.value)
      if (/\.\s*$/.test(actual)) enviarLectura(actual)
    }, 120)
  }

  function porManual(event: FormEvent) {
    event.preventDefault()
    void registrar({ metodo: 'manual', ...manual })
  }

  async function asociar(event: FormEvent) {
    event.preventDefault()
    if (!token || !eventoId || !codigoLibre) return
    setBusy(true)
    setError(null)
    setOk(null)

    try {
      const response = await api<Data<Asistencia>>(`/api/v1/eventos/${eventoId}/asistencias/asociar`, {
        method: 'POST',
        token,
        body: JSON.stringify({
          lecturaCruda: codigoLibre.contenido,
          formato: codigoLibre.formato,
          ...vinculo,
        }),
      })
      setUltima(response.data)
      setTotal((value) => value + 1)
      setPage(1)
      setCodigoLibre(null)
      setVinculo({ tipoDocumento: 'CC', numeroDocumento: '' })
      setAviso(response.data.persona?.fullName ?? 'La entrada quedó guardada')
      const codigo = response.data.constancia?.codigoVerificacion
      setOk(
        codigo
          ? `Registrado: ${response.data.persona?.fullName ?? 'asistencia'}. Código ${codigo}`
          : `Registrado: ${response.data.persona?.fullName ?? 'asistencia'}`,
      )
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudo asociar el código'))
    } finally {
      setBusy(false)
    }
  }

  async function exportar() {
    if (!token || !eventoId) return
    setExporting(true)
    setError(null)

    try {
      const filas = await collectPages<Asistencia>(`/api/v1/eventos/${eventoId}/asistencias`, token)
      const evento = eventos.find((item) => String(item.id) === eventoId)
      await descargarExcelAsistencia(filas, evento)
      await Swal.fire({
        icon: 'success',
        title: 'Excel descargado',
        text: `Reporte de ${filas.length} registrado${filas.length === 1 ? '' : 's'} listo. Ábrelo con Excel.`,
        confirmButtonText: 'Listo',
        confirmButtonColor: '#b91c1c',
      })
    } catch (cause) {
      const mensaje = errorMessage(cause, 'No se pudo descargar el Excel')
      setError(mensaje)
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo descargar',
        text: mensaje,
        confirmButtonText: 'Cerrar',
        confirmButtonColor: '#b91c1c',
      })
    } finally {
      setExporting(false)
    }
  }

  function descargarPdf(codigo: string, folio: string) {
    downloadFile(`/api/v1/certificados/${codigo}/descarga`, `constancia-${folio}.pdf`).catch((cause: unknown) =>
      setError(errorMessage(cause, 'No se pudo descargar el PDF')),
    )
  }

  return (
    <>
      {aviso && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-neutral-950/45 px-6" role="alertdialog" aria-label="Asistencia registrada">
          <div className="aviso-pop w-full max-w-xs rounded-2xl bg-white px-6 py-8 text-center shadow-[0_18px_40px_rgba(15,23,42,0.2)]">
            <span className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle size={42} weight="fill" />
            </span>
            <h3 className="mt-4 text-xl font-extrabold tracking-tight text-neutral-950">Asistencia registrada</h3>
            <p className="mt-1 text-sm font-semibold text-neutral-600">{aviso}</p>
          </div>
        </div>
      )}
      <Puerta
        eventoId={eventoId}
        token={token}
        abierta={puertaAbierta}
        facing={facing}
        onFacing={setFacing}
        onCerrar={() => setPuertaAbierta(false)}
        onSinUsuario={(lectura) => {
          setCodigoLibre(lectura)
          setManualOpen(false)
          setError('El código fue leído, pero no se encontró un usuario asociado.')
        }}
        onManual={(prefijo) => {
          setPuertaAbierta(false)
          setManualOpen(true)
          if (prefijo) {
            setManual((actual) => ({
              ...actual,
              numeroDocumento: prefijo,
            }))
            setError(
              `La foto no alcanzó a leer el PDF417. Completa la cédula (va después de la M bajo el código). Empezó por ${prefijo}…`,
            )
          } else {
            setError('La foto no pudo leer el código. Escribe el número de cédula del afiliado.')
          }
        }}
        onEntrada={(asistencia) => {
          setUltima(asistencia)
          setTotal((value) => value + 1)
          setPage(1)
          setAviso(asistencia.persona?.fullName ?? 'La entrada quedó guardada')
          const codigo = asistencia.constancia?.codigoVerificacion
          setError(null)
          setOk(
            codigo
              ? `Registrado: ${asistencia.persona?.fullName ?? 'asistencia'}. Código ${codigo}`
              : `Registrado: ${asistencia.persona?.fullName ?? 'asistencia'}`,
          )
        }}
        onEstado={(mensaje, fallo) => {
          if (fallo) setError(mensaje)
        }}
      />
    <div className={puertaAbierta ? 'hidden' : 'space-y-4'}>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-neutral-950">Asistencia</h2>
          <p className="text-sm font-medium text-neutral-600">
            {eventoId ? 'Registros del evento en curso' : 'Elige el evento en curso'}
          </p>
        </div>
        {eventoId && (
          <span className="inline-flex items-center gap-2 rounded-full bg-red-sinova px-4 py-2 text-sm font-extrabold text-white shadow-[0_8px_20px_rgba(185,28,28,0.25)]">
            <span className="grid size-7 place-items-center rounded-full bg-white/20 text-base tabular-nums">
              {total}
            </span>
            registrado{total === 1 ? '' : 's'}
          </span>
        )}
      </header>

      <Notice error={error} ok={ok} />

      <Field label="Evento">
        <SelectInput
          value={eventoId}
          onChange={(event) => {
            setOk(null)
            setError(null)
            setPuertaAbierta(false)
            setPage(1)
            setParams(event.target.value ? { evento: event.target.value } : {})
          }}
        >
          <option value="">Seleccione un evento</option>
          {eventos.map((evento) => (
            <option key={evento.id} value={evento.id}>
              {evento.nombre} · {formatFecha(evento.fecha)} {formatHora(evento.horaInicio)}
            </option>
          ))}
        </SelectInput>
      </Field>

      {!puertaAbierta && (
        <BotonPuerta
          abierta={false}
          disabled={!eventoId}
          onClick={() => {
            setError(null)
            setManualOpen(false)
            setPuertaAbierta(true)
          }}
        />
      )}

      <div className="flex flex-wrap items-center gap-2">
        <GhostButton type="button" disabled={!eventoId} onClick={() => setManualOpen((value) => !value)}>
          {manualOpen ? 'Cerrar manual' : 'Registro manual'}
        </GhostButton>
        <PrimaryButton
          type="button"
          className="gap-2"
          disabled={!eventoId || exporting}
          onClick={() => void exportar()}
        >
          <FileXls size={18} weight="bold" />
          {exporting ? 'Generando Excel…' : 'Descargar Excel'}
        </PrimaryButton>
      </div>

      <form onSubmit={porCodigo}>
        <Field label="Lector USB o código escrito">
          <TextInput
            ref={inputRef}
            disabled={!eventoId}
            value={lectura}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="Cédula, carné o QR. El lector cierra con Enter o con un punto"
            onChange={alEscribir}
          />
        </Field>
      </form>

      {codigoLibre && (
        <form className="grid gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:grid-cols-2" onSubmit={(event) => void asociar(event)}>
          <div className="sm:col-span-2">
            <p className="text-sm font-extrabold text-amber-950">Código leído sin cédula clara</p>
            <p className="mt-1 text-sm font-medium text-amber-900">
              Formato {codigoLibre.formato}. Escribe la cédula del afiliado para asociar este código y registrar la asistencia.
            </p>
            <p className="mt-2 break-all rounded-xl bg-white px-3 py-2 font-mono text-sm text-neutral-800">{codigoLibre.visible}</p>
          </div>
          <Field label="Tipo de documento">
            <SelectInput
              value={vinculo.tipoDocumento}
              onChange={(event) => setVinculo({ ...vinculo, tipoDocumento: event.target.value })}
            >
              {TIPOS_DOCUMENTO.map((tipo) => (
                <option key={tipo}>{tipo}</option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Número de cédula">
            <TextInput
              required
              inputMode="numeric"
              value={vinculo.numeroDocumento}
              onChange={(event) => setVinculo({ ...vinculo, numeroDocumento: event.target.value })}
            />
          </Field>
          <div className="flex gap-2 sm:col-span-2">
            <PrimaryButton type="submit" disabled={busy || !eventoId}>
              Asociar y registrar
            </PrimaryButton>
            <GhostButton type="button" onClick={() => setCodigoLibre(null)}>
              Descartar
            </GhostButton>
          </div>
        </form>
      )}

      {manualOpen && (
        <form className="grid gap-3 rounded-2xl bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.04)] sm:grid-cols-2" onSubmit={porManual}>
          <Field label="Tipo de documento">
            <SelectInput
              value={manual.tipoDocumento}
              onChange={(event) => setManual({ ...manual, tipoDocumento: event.target.value })}
            >
              {TIPOS_DOCUMENTO.map((tipo) => (
                <option key={tipo}>{tipo}</option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Número de cédula">
            <TextInput
              required
              inputMode="numeric"
              value={manual.numeroDocumento}
              onChange={(event) => setManual({ ...manual, numeroDocumento: event.target.value })}
            />
          </Field>
          <p className="sm:col-span-2 text-sm font-medium text-neutral-600">
            Solo se registra si esa cédula está en la lista de afiliados del centro.
          </p>
          <PrimaryButton type="submit" className="sm:col-span-2" disabled={busy || !eventoId}>
            Registrar asistencia
          </PrimaryButton>
        </form>
      )}

      {ultima?.constancia?.estado === 'emitido' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-emerald-50 px-4 py-3">
          <p className="text-sm font-semibold text-emerald-950">
            {ultima.persona?.fullName}
            <span className="mt-0.5 block font-medium text-emerald-800">Folio {ultima.constancia.folio}</span>
          </p>
          <GhostButton
            type="button"
            onClick={() => descargarPdf(ultima.constancia!.codigoVerificacion, ultima.constancia!.folio)}
          >
            Descargar PDF
          </GhostButton>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl bg-white shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
        {eventoId && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 px-4 py-3">
            <p className="text-sm font-bold text-neutral-800">Últimos registros</p>
            <span className="inline-flex items-center rounded-full bg-neutral-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-neutral-700">
              Total {total}
            </span>
          </div>
        )}
        {!eventoId ? (
          <p className="px-4 py-10 text-center text-sm font-medium text-neutral-600">Elige un evento para ver quién ha entrado.</p>
        ) : lista.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm font-medium text-neutral-600">Todavía no hay asistencias en este evento.</p>
        ) : (
          <>
            <ul className="divide-y divide-neutral-100 md:hidden">
              {lista.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-neutral-950">{item.persona?.fullName}</p>
                    <p className="text-sm font-medium text-neutral-600">
                      {item.persona?.tipoDocumento} {item.persona?.numeroDocumento} · {horaEntrada(item.fechaHoraEntrada)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">
                      {item.metodo === 'codigo_barras' ? 'Escáner' : 'Manual'}
                    </span>
                    {item.constancia?.estado === 'emitido' && (
                      <GhostButton
                        type="button"
                        onClick={() => descargarPdf(item.constancia!.codigoVerificacion, item.constancia!.folio)}
                      >
                        PDF
                      </GhostButton>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <div className="hidden md:block">
              <DataTable heads={['Persona', 'Documento', 'Método', 'Hora', 'Código', 'PDF']}>
                {lista.map((item) => (
                  <tr key={item.id}>
                    <Td className="font-bold">{item.persona?.fullName}</Td>
                    <Td>
                      {item.persona?.tipoDocumento} {item.persona?.numeroDocumento}
                    </Td>
                    <Td>
                      <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">
                        {item.metodo === 'codigo_barras' ? 'Escáner' : 'Manual'}
                      </span>
                    </Td>
                    <Td>{horaEntrada(item.fechaHoraEntrada)}</Td>
                    <Td>
                      {item.constancia
                        ? item.constancia.estado === 'emitido'
                          ? item.constancia.codigoVerificacion
                          : 'Anulada'
                        : 'Pendiente'}
                    </Td>
                    <Td>
                      {item.constancia?.estado === 'emitido' && (
                        <GhostButton
                          type="button"
                          onClick={() => descargarPdf(item.constancia!.codigoVerificacion, item.constancia!.folio)}
                        >
                          PDF
                        </GhostButton>
                      )}
                    </Td>
                  </tr>
                ))}
              </DataTable>
            </div>
          </>
        )}
        {eventoId && total > 0 && (
          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 px-4 py-3">
            <p className="text-sm font-medium text-neutral-600">
              Página {page} de {lastPage}
            </p>
            <div className="flex items-center gap-2">
              <GhostButton type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
                Anterior
              </GhostButton>
              <span className="grid size-8 place-items-center rounded-lg bg-red-sinova text-sm font-bold text-white">{page}</span>
              <GhostButton type="button" disabled={page >= lastPage} onClick={() => setPage((value) => value + 1)}>
                Siguiente
              </GhostButton>
            </div>
          </footer>
        )}
      </section>
    </div>
    </>
  )
}

function sinPuntoDeLector(valor: string) {
  return valor.replace(/[\r\n]+$/g, '').replace(/(?:\.[ \t]*)+$/g, '').trim()
}

function horaEntrada(valor: string) {
  return new Date(valor).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })
}

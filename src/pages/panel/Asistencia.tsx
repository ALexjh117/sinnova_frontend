import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BotonPuerta, Puerta } from '@/components/panel/Puerta'
import {
  DataTable,
  Field,
  GhostButton,
  Notice,
  PageGrid,
  PrimaryButton,
  SelectInput,
  Td,
  TextInput,
} from '@/components/panel/ui'
import { api, collectPages, downloadFile, errorMessage } from '@/lib/api'
import { formatFecha, formatHora } from '@/lib/fecha'
import { useSession } from '@/lib/session'
import { TIPOS_DOCUMENTO, type Asistencia, type Data, type Evento, type Page } from '@/types/account'

export default function Asistencia() {
  const { token } = useSession()
  const [params, setParams] = useSearchParams()
  const eventoId = params.get('evento') ?? ''
  const inputRef = useRef<HTMLInputElement>(null)
  const [eventos, setEventos] = useState<Evento[]>([])
  const [lista, setLista] = useState<Asistencia[]>([])
  const [lectura, setLectura] = useState('')
  const [manual, setManual] = useState({
    tipoDocumento: 'CC',
    numeroDocumento: '',
    nombres: '',
    apellidos: '',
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

  useEffect(() => {
    if (!token) return
    collectPages<Evento>('/api/v1/eventos?estado=en_curso', token)
      .then(setEventos)
      .catch((cause: unknown) => setError(errorMessage(cause, 'No se pudieron cargar los eventos')))
  }, [token])

  useEffect(() => {
    if (!token || !eventoId) {
      setLista([])
      setTotal(0)
      setLastPage(1)
      return
    }

    api<Page<Asistencia>>(`/api/v1/eventos/${eventoId}/asistencias?page=${page}&perPage=20`, { token })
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
      setPage(1)
      const codigo = response.data.constancia?.codigoVerificacion
      setOk(
        codigo
          ? `Registrado: ${response.data.persona?.fullName ?? 'asistencia'}. Código ${codigo}`
          : `Registrado: ${response.data.persona?.fullName ?? 'asistencia'}`,
      )
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudo registrar la asistencia'))
    } finally {
      setBusy(false)
      inputRef.current?.focus()
    }
  }

  function porCodigo(event: FormEvent) {
    event.preventDefault()
    const lecturaCruda = lectura.trim()
    if (!lecturaCruda) return
    setLectura('')
    void registrar({ metodo: 'codigo_barras', lecturaCruda })
  }

  function porManual(event: FormEvent) {
    event.preventDefault()
    void registrar({ metodo: 'manual', ...manual })
  }

  async function exportar() {
    if (!token || !eventoId) return
    setExporting(true)
    setError(null)

    try {
      const filas = await collectPages<Asistencia>(`/api/v1/eventos/${eventoId}/asistencias`, token)
      const evento = eventos.find((item) => String(item.id) === eventoId)
      const nombre = (evento?.nombre ?? `evento-${eventoId}`).replace(/[^\w.-]+/g, '-')
      descargarCsv(filas, `asistencia-${nombre}.csv`)
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudo descargar el reporte'))
    } finally {
      setExporting(false)
    }
  }

  return (
    <PageGrid
      title="Asistencia"
      actions={
        <>
          <BotonPuerta
            abierta={puertaAbierta}
            disabled={!eventoId}
            onClick={() => {
              setError(null)
              setPuertaAbierta((value) => !value)
            }}
          />
          <GhostButton type="button" disabled={!eventoId || exporting} onClick={() => void exportar()}>
            {exporting ? 'Exportando…' : 'Descargar reporte'}
          </GhostButton>
          <GhostButton type="button" disabled={!eventoId} onClick={() => setManualOpen((value) => !value)}>
            {manualOpen ? 'Cerrar captura' : 'Captura manual'}
          </GhostButton>
        </>
      }
      metrics={[
        { label: 'Registrados', value: String(total) },
        { label: 'Eventos en curso', value: String(eventos.length) },
        { label: 'Modo', value: manualOpen ? 'Manual' : 'Código' },
      ]}
      notice={<Notice error={error} ok={ok} />}
      toolbar={
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-end">
          <Field label="Evento en curso">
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
          <form onSubmit={porCodigo}>
            <Field label="Código de barras">
              <TextInput
                ref={inputRef}
                disabled={!eventoId}
                value={lectura}
                placeholder="El lector escribe aquí y envía Enter"
                onChange={(event) => setLectura(event.target.value)}
              />
            </Field>
          </form>
        </div>
      }
      form={
        puertaAbierta || manualOpen ? (
        <>
        <Puerta
          eventoId={eventoId}
          token={token}
          abierta={puertaAbierta}
          facing={facing}
          onFacing={setFacing}
          onEntrada={(asistencia) => {
            setUltima(asistencia)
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
        {manualOpen ? (
          <form className="grid gap-3 border-t border-neutral-100 pt-4 sm:grid-cols-2" onSubmit={porManual}>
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
            <Field label="Número">
              <TextInput
                required
                value={manual.numeroDocumento}
                onChange={(event) => setManual({ ...manual, numeroDocumento: event.target.value })}
              />
            </Field>
            <Field label="Nombres">
              <TextInput required value={manual.nombres} onChange={(event) => setManual({ ...manual, nombres: event.target.value })} />
            </Field>
            <Field label="Apellidos">
              <TextInput required value={manual.apellidos} onChange={(event) => setManual({ ...manual, apellidos: event.target.value })} />
            </Field>
            <PrimaryButton type="submit" disabled={busy || !eventoId}>
              Registrar
            </PrimaryButton>
          </form>
        ) : null}
        </>
        ) : null
      }
      footer={
        eventoId && lastPage > 1 ? (
          <>
            <GhostButton type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
              Anterior
            </GhostButton>
            <span className="grid size-8 place-items-center rounded-lg bg-red-sinova text-sm font-bold text-white">
              {page}
            </span>
            <GhostButton type="button" disabled={page >= lastPage} onClick={() => setPage((value) => value + 1)}>
              Siguiente
            </GhostButton>
          </>
        ) : null
      }
    >
      <>
      {ultima?.constancia?.estado === 'emitido' && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 bg-emerald-50 px-4 py-3">
          <p className="text-sm font-semibold text-emerald-900">
            {ultima.persona?.fullName}. Código {ultima.constancia.codigoVerificacion}. Folio {ultima.constancia.folio}
          </p>
          <GhostButton
            type="button"
            onClick={() =>
              downloadFile(
                `/api/v1/certificados/${ultima.constancia?.codigoVerificacion}/descarga`,
                `constancia-${ultima.constancia?.folio}.pdf`,
              ).catch((cause: unknown) => setError(errorMessage(cause, 'No se pudo descargar el PDF')))
            }
          >
            Descargar PDF
          </GhostButton>
        </div>
      )}
      {!eventoId ? (
        <p className="px-4 py-10 text-center text-sm font-medium text-neutral-500">
          Elija un evento en curso para ver la asistencia.
        </p>
      ) : lista.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm font-medium text-neutral-500">
          Todavía no hay asistencias en este evento.
        </p>
      ) : (
        <DataTable heads={['Persona', 'Documento', 'Método', 'Hora', 'Código', 'PDF']}>
          {lista.map((item) => (
            <tr key={item.id}>
              <Td className="font-bold">{item.persona?.fullName}</Td>
              <Td>
                {item.persona?.tipoDocumento} {item.persona?.numeroDocumento}
              </Td>
              <Td>{item.metodo === 'codigo_barras' ? 'Código de barras' : 'Manual'}</Td>
              <Td>
                {new Date(item.fechaHoraEntrada).toLocaleTimeString('es-CO', {
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </Td>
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
                    onClick={() =>
                      downloadFile(
                        `/api/v1/certificados/${item.constancia?.codigoVerificacion}/descarga`,
                        `constancia-${item.constancia?.folio}.pdf`,
                      ).catch((cause: unknown) => setError(errorMessage(cause, 'No se pudo descargar el PDF')))
                    }
                  >
                    PDF
                  </GhostButton>
                )}
              </Td>
            </tr>
          ))}
        </DataTable>
      )}
      </>
    </PageGrid>
  )
}

function descargarCsv(filas: Asistencia[], filename: string) {
  const encabezado = ['Persona', 'Tipo', 'Documento', 'Método', 'Entrada', 'Código', 'Constancia']
  const lineas = filas.map((item) =>
    [
      item.persona?.fullName ?? '',
      item.persona?.tipoDocumento ?? '',
      item.persona?.numeroDocumento ?? '',
      item.metodo === 'codigo_barras' ? 'Código de barras' : 'Manual',
      new Date(item.fechaHoraEntrada).toLocaleString('es-CO'),
      item.constancia?.codigoVerificacion ?? '',
      item.constancia ? (item.constancia.estado === 'emitido' ? 'Vigente' : 'Anulada') : 'Pendiente',
    ]
      .map(celda)
      .join(','),
  )
  const blob = new Blob([`\uFEFF${[encabezado.join(','), ...lineas].join('\n')}`], {
    type: 'text/csv;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function celda(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`
  return value
}

import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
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
import { formatFecha } from '@/lib/fecha'
import { useSession } from '@/lib/session'
import type { Constancia, Data, Evento } from '@/types/account'

export default function Constancias() {
  const { token } = useSession()
  const [params, setParams] = useSearchParams()
  const eventoId = params.get('evento') ?? ''
  const [eventos, setEventos] = useState<Evento[]>([])
  const [lista, setLista] = useState<Constancia[]>([])
  const [codigo, setCodigo] = useState('')
  const [consulta, setConsulta] = useState<Constancia | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [reload, setReload] = useState(0)
  const [verificarOpen, setVerificarOpen] = useState(false)

  useEffect(() => {
    if (!token) return
    Promise.all([
      collectPages<Evento>('/api/v1/eventos?estado=en_curso', token),
      collectPages<Evento>('/api/v1/eventos?estado=cerrado', token),
    ])
      .then(([enCurso, cerrados]) => setEventos([...enCurso, ...cerrados]))
      .catch((cause: unknown) => setError(errorMessage(cause, 'No se pudieron cargar los eventos')))
  }, [token])

  useEffect(() => {
    if (!token || !eventoId) {
      setLista([])
      return
    }

    api<Data<Constancia[]>>(`/api/v1/eventos/${eventoId}/certificados`, { token })
      .then((body) => setLista(body.data))
      .catch((cause: unknown) => setError(errorMessage(cause, 'No se pudieron cargar las constancias')))
  }, [token, eventoId, reload])

  async function emitir() {
    if (!token || !eventoId) return
    setBusy(true)
    setError(null)
    setOk(null)

    try {
      const body = await api<Data<Constancia[]>>(`/api/v1/eventos/${eventoId}/certificados`, {
        method: 'POST',
        token,
      })
      setOk(
        body.data.length
          ? `Se emitieron ${body.data.length} constancias`
          : 'No había asistencias pendientes',
      )
      setReload((value) => value + 1)
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudieron emitir las constancias'))
    } finally {
      setBusy(false)
    }
  }

  async function anular(id: number) {
    if (!token) return
    setError(null)
    setOk(null)

    try {
      await api(`/api/v1/certificados/${id}/estado`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ estado: 'anulado' }),
      })
      setOk('Constancia anulada')
      setReload((value) => value + 1)
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudo anular la constancia'))
    }
  }

  async function verificar(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setConsulta(null)

    try {
      const body = await api<Data<Constancia>>(`/api/v1/certificados/${encodeURIComponent(codigo.trim())}`)
      setConsulta(body.data)
    } catch (cause) {
      setError(errorMessage(cause, 'No se encontró esa constancia'))
    }
  }

  const vigentes = lista.filter((item) => item.estado === 'emitido').length

  return (
    <PageGrid
      title="Constancias"
      actions={
        <>
          <GhostButton type="button" onClick={() => setVerificarOpen((value) => !value)}>
            {verificarOpen ? 'Cerrar verificación' : 'Verificar código'}
          </GhostButton>
          <PrimaryButton type="button" disabled={!eventoId || busy} onClick={emitir}>
            {busy ? 'Emitiendo…' : 'Emitir pendientes'}
          </PrimaryButton>
        </>
      }
      metrics={[
        { label: 'Total', value: String(lista.length) },
        { label: 'Vigentes', value: String(vigentes) },
        { label: 'Anuladas', value: String(lista.length - vigentes) },
      ]}
      notice={<Notice error={error} ok={ok} />}
      toolbar={
        <Field label="Evento">
          <SelectInput
            value={eventoId}
            onChange={(event) => setParams(event.target.value ? { evento: event.target.value } : {})}
          >
            <option value="">Seleccione un evento</option>
            {eventos.map((evento) => (
              <option key={evento.id} value={evento.id}>
                {evento.nombre} · {formatFecha(evento.fecha)}
              </option>
            ))}
          </SelectInput>
        </Field>
      }
      form={
        verificarOpen ? (
          <form className="flex flex-wrap items-end gap-3 border-t border-neutral-100 pt-4" onSubmit={verificar}>
            <div className="min-w-56 flex-1">
              <Field label="Código">
                <TextInput required value={codigo} onChange={(event) => setCodigo(event.target.value)} />
              </Field>
            </div>
            <PrimaryButton type="submit">Verificar</PrimaryButton>
            {consulta && (
              <p className="w-full text-sm font-medium text-neutral-700">
                {consulta.persona?.fullName} · {consulta.evento?.nombre} ·{' '}
                {consulta.estado === 'emitido' ? 'Vigente' : 'Anulada'} · folio {consulta.folio}
              </p>
            )}
          </form>
        ) : null
      }
    >
      {!eventoId ? (
        <p className="px-4 py-10 text-center text-sm font-medium text-neutral-500">Elija un evento para ver sus constancias.</p>
      ) : lista.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm font-medium text-neutral-500">Este evento todavía no tiene constancias.</p>
      ) : (
        <DataTable heads={['Persona', 'Folio', 'Código', 'Estado', 'Acciones']}>
          {lista.map((item) => (
            <tr key={item.id}>
              <Td className="font-bold">{item.persona?.fullName ?? 'Sin persona'}</Td>
              <Td>{item.folio}</Td>
              <Td>{item.codigoVerificacion}</Td>
              <Td>{item.estado === 'emitido' ? 'Vigente' : 'Anulada'}</Td>
              <Td>
                {item.estado === 'emitido' && (
                  <span className="flex gap-2">
                    <GhostButton
                      type="button"
                      onClick={() =>
                        downloadFile(
                          `/api/v1/certificados/${item.codigoVerificacion}/descarga`,
                          `constancia-${item.folio}.pdf`,
                        ).catch((cause: unknown) => setError(errorMessage(cause, 'No se pudo descargar el PDF')))
                      }
                    >
                      PDF
                    </GhostButton>
                    <GhostButton type="button" onClick={() => anular(item.id)}>
                      Anular
                    </GhostButton>
                  </span>
                )}
              </Td>
            </tr>
          ))}
        </DataTable>
      )}
    </PageGrid>
  )
}

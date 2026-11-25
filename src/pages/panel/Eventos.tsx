import { useEffect, useState, type FormEvent } from 'react'
import { MapPin } from '@phosphor-icons/react'
import { Link } from 'react-router-dom'
import { ModuleBanner } from '@/components/panel/ModuleBanner'
import {
  AreaInput,
  CrudSteps,
  DataTable,
  EstadoPill,
  Field,
  GhostButton,
  Notice,
  PageGrid,
  PrimaryButton,
  SelectInput,
  Td,
  TextInput,
} from '@/components/panel/ui'
import { api, errorMessage } from '@/lib/api'
import { ESTADO } from '@/lib/estado'
import { formatFecha, formatHora } from '@/lib/fecha'
import { useSession } from '@/lib/session'
import type { Data, Evento, EventoEstado, Page } from '@/types/account'

export default function Eventos() {
  const { token } = useSession()
  const [eventos, setEventos] = useState<Evento[]>([])
  const [estado, setEstado] = useState('')
  const [fecha, setFecha] = useState('')
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [paso, setPaso] = useState<'gestionar' | 'creados'>('creados')
  const [total, setTotal] = useState(0)
  const [reload, setReload] = useState(0)
  const [form, setForm] = useState({
    nombre: '',
    descripcion: '',
    lugar: '',
    fecha: '',
    horaInicio: '',
    horaFin: '',
  })

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }

    const params = new URLSearchParams({ page: String(page), perPage: '20' })
    if (estado) params.set('estado', estado)
    if (fecha) params.set('fecha', fecha)

    let active = true
    setLoading(true)

    api<Page<Evento>>(`/api/v1/eventos?${params}`, { token })
      .then((body) => {
        if (!active) return
        setEventos(body.data)
        setLastPage(body.metadata.lastPage)
        setTotal(body.metadata.total)
      })
      .catch((cause: unknown) => {
        if (active) setError(errorMessage(cause, 'No se pudieron cargar los eventos'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [token, estado, fecha, page, reload])

  async function crear(event: FormEvent) {
    event.preventDefault()
    if (!token) return
    setError(null)
    setOk(null)
    setCreating(true)

    try {
      const body = await api<Data<Evento>>('/api/v1/eventos', {
        method: 'POST',
        token,
        body: JSON.stringify({
          nombre: form.nombre,
          descripcion: form.descripcion || null,
          lugar: form.lugar || null,
          fecha: form.fecha,
          horaInicio: form.horaInicio,
          horaFin: form.horaFin,
        }),
      })
      setOk(`Evento creado: ${body.data.nombre}`)
      setForm({ nombre: '', descripcion: '', lugar: '', fecha: '', horaInicio: '', horaFin: '' })
      setPage(1)
      setEstado('')
      setFecha('')
      setPaso('creados')
      setReload((value) => value + 1)
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudo crear el evento'))
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="space-y-4">
    <ModuleBanner
      title="Gestión de Eventos"
      text="Organiza, controla y administra tus eventos de formación."
    />
    <PageGrid
      steps={
        <CrudSteps
          value={paso}
          onChange={setPaso}
          steps={[
            { id: 'gestionar', label: 'Gestionar evento' },
            { id: 'creados', label: 'Eventos creados' },
          ]}
        />
      }
      metrics={
        paso === 'creados'
          ? [
              { label: 'Total', value: String(total) },
              { label: 'En esta página', value: String(eventos.length) },
              { label: 'Página', value: `${page} de ${lastPage}` },
            ]
          : undefined
      }
      notice={<Notice error={error} ok={ok} />}
      toolbar={
        paso === 'creados' ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Estado">
            <SelectInput
              value={estado}
              onChange={(event) => {
                setPage(1)
                setEstado(event.target.value)
              }}
            >
              <option value="">Todos</option>
              {(Object.keys(ESTADO) as EventoEstado[]).map((item) => (
                <option key={item} value={item}>
                  {ESTADO[item].label}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Fecha">
            <TextInput
              type="date"
              value={fecha}
              onChange={(event) => {
                setPage(1)
                setFecha(event.target.value)
              }}
            />
          </Field>
        </div>
        ) : null
      }
      form={
        paso === 'gestionar' ? (
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={crear}>
            <Field label="Nombre">
              <TextInput required value={form.nombre} onChange={(event) => setForm({ ...form, nombre: event.target.value })} />
            </Field>
            <Field label="Lugar">
              <TextInput value={form.lugar} onChange={(event) => setForm({ ...form, lugar: event.target.value })} />
            </Field>
            <Field label="Fecha">
              <TextInput required type="date" value={form.fecha} onChange={(event) => setForm({ ...form, fecha: event.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Hora inicio">
                <TextInput required type="time" value={form.horaInicio} onChange={(event) => setForm({ ...form, horaInicio: event.target.value })} />
              </Field>
              <Field label="Hora fin">
                <TextInput required type="time" value={form.horaFin} onChange={(event) => setForm({ ...form, horaFin: event.target.value })} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Descripción">
                <AreaInput value={form.descripcion} onChange={(event) => setForm({ ...form, descripcion: event.target.value })} />
              </Field>
            </div>
            <div className="sm:col-span-2 flex gap-2">
              <PrimaryButton type="submit" disabled={creating}>
                {creating ? 'Creando…' : 'Crear evento'}
              </PrimaryButton>
              <GhostButton type="button" onClick={() => setPaso('creados')}>
                Ver creados
              </GhostButton>
            </div>
          </form>
        ) : null
      }
      footer={
        paso === 'creados' ? (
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
      {paso === 'gestionar' ? null : loading ? (
        <div className="h-28 animate-pulse bg-neutral-50" />
      ) : eventos.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm font-medium text-neutral-500">No hay eventos con ese filtro.</p>
      ) : (
        <DataTable heads={['Evento', 'Fecha', 'Horario', 'Lugar', 'Estado', 'Acciones']}>
          {eventos.map((evento) => (
            <tr key={evento.id} className="hover:bg-neutral-50">
              <Td>
                <Link to={`/panel/eventos/${evento.id}`} className="font-bold hover:text-red-sinova">
                  {evento.nombre}
                </Link>
              </Td>
              <Td>{formatFecha(evento.fecha)}</Td>
              <Td>
                {formatHora(evento.horaInicio)} – {formatHora(evento.horaFin)}
              </Td>
              <Td>
                <span className="inline-flex items-center gap-1">
                  <MapPin size={12} weight="fill" />
                  {evento.lugar || 'Sin lugar'}
                </span>
              </Td>
              <Td>
                <EstadoPill estado={evento.estado} />
              </Td>
              <Td>
                <Link
                  to={`/panel/eventos/${evento.id}`}
                  className="inline-flex items-center rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs font-bold hover:bg-neutral-50"
                >
                  Gestionar
                </Link>
              </Td>
            </tr>
          ))}
        </DataTable>
      )}
    </PageGrid>
    </div>
  )
}

import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AreaInput,
  EstadoPill,
  Field,
  GhostButton,
  Notice,
  PageGrid,
  PrimaryButton,
  TextInput,
} from '@/components/panel/ui'
import { api, errorMessage } from '@/lib/api'
import { SIGUIENTE } from '@/lib/estado'
import { formatFecha, formatHora } from '@/lib/fecha'
import { useSession } from '@/lib/session'
import type { Data, Evento } from '@/types/account'

export default function EventoDetalle() {
  const { id } = useParams()
  const { token } = useSession()
  const [evento, setEvento] = useState<Evento | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    if (!token || !id) return
    let active = true

    api<Data<Evento>>(`/api/v1/eventos/${id}`, { token })
      .then((body) => {
        if (active) setEvento(body.data)
      })
      .catch((cause: unknown) => {
        if (active) setError(errorMessage(cause, 'No se pudo abrir el evento'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [token, id])

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token || !evento) return
    const data = new FormData(event.currentTarget)
    setSaving(true)
    setError(null)
    setOk(null)

    try {
      const body = await api<Data<Evento>>(`/api/v1/eventos/${evento.id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({
          nombre: String(data.get('nombre') ?? ''),
          descripcion: String(data.get('descripcion') ?? '') || null,
          lugar: String(data.get('lugar') ?? '') || null,
          fecha: String(data.get('fecha') ?? ''),
          horaInicio: String(data.get('horaInicio') ?? ''),
          horaFin: String(data.get('horaFin') ?? ''),
        }),
      })
      setEvento(body.data)
      setEditing(false)
      setOk('Evento actualizado')
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudo actualizar el evento'))
    } finally {
      setSaving(false)
    }
  }

  async function cambiar(estado: Evento['estado']) {
    if (!token || !evento) return
    setError(null)
    setOk(null)

    try {
      const body = await api<Data<Evento>>(`/api/v1/eventos/${evento.id}/estado`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ estado }),
      })
      setEvento(body.data)
      setOk('Estado actualizado')
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudo cambiar el estado'))
    }
  }

  if (loading) return <div className="h-40 animate-pulse rounded-2xl bg-white" />
  if (!evento) return <Notice error={error ?? 'Evento no encontrado'} />

  const editable = evento.estado === 'programado' || evento.estado === 'en_curso'

  return (
    <div className="space-y-3">
      <Link to="/panel/eventos" className="text-sm font-bold text-red-sinova">
        Volver a eventos
      </Link>
      <PageGrid
        title={evento.nombre}
        actions={
          <>
            <EstadoPill estado={evento.estado} />
            {SIGUIENTE[evento.estado].map((item) =>
              item.estado === 'cancelado' ? (
                <GhostButton key={item.estado} type="button" onClick={() => cambiar(item.estado)}>
                  {item.label}
                </GhostButton>
              ) : (
                <PrimaryButton key={item.estado} type="button" onClick={() => cambiar(item.estado)}>
                  {item.label}
                </PrimaryButton>
              ),
            )}
            {evento.estado === 'en_curso' && (
              <Link
                to={`/panel/asistencia?evento=${evento.id}`}
                className="inline-flex items-center rounded-full bg-neutral-900 px-4 py-2.5 text-sm font-bold text-white"
              >
                Registrar asistencia
              </Link>
            )}
            {(evento.estado === 'en_curso' || evento.estado === 'cerrado') && (
              <Link
                to={`/panel/constancias?evento=${evento.id}`}
                className="inline-flex items-center rounded-full border border-neutral-200 bg-white px-4 py-2.5 text-sm font-bold"
              >
                Constancias
              </Link>
            )}
            {(evento.estado === 'en_curso' || evento.estado === 'cerrado') && (
              <GhostButton
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(`${window.location.origin}/constancia?evento=${evento.id}`)
                  setOk('Enlace del participante copiado')
                  setError(null)
                }}
              >
                Copiar enlace del participante
              </GhostButton>
            )}
            {editable && (
              <GhostButton type="button" onClick={() => setEditing((value) => !value)}>
                {editing ? 'Cerrar' : 'Editar'}
              </GhostButton>
            )}
          </>
        }
        metrics={[
          { label: 'Fecha', value: formatFecha(evento.fecha) },
          { label: 'Horario', value: `${formatHora(evento.horaInicio)} – ${formatHora(evento.horaFin)}` },
          { label: 'Lugar', value: evento.lugar || 'Sin lugar' },
        ]}
        notice={<Notice error={error} ok={ok} />}
        form={
          editable && editing ? (
            <form className="grid gap-3 sm:grid-cols-2" onSubmit={guardar}>
              <Field label="Nombre">
                <TextInput name="nombre" required defaultValue={evento.nombre} />
              </Field>
              <Field label="Lugar">
                <TextInput name="lugar" defaultValue={evento.lugar ?? ''} />
              </Field>
              <Field label="Fecha">
                <TextInput name="fecha" type="date" required defaultValue={evento.fecha ?? ''} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Hora inicio">
                  <TextInput name="horaInicio" type="time" required defaultValue={evento.horaInicio} />
                </Field>
                <Field label="Hora fin">
                  <TextInput name="horaFin" type="time" required defaultValue={evento.horaFin} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Descripción">
                  <AreaInput name="descripcion" defaultValue={evento.descripcion ?? ''} />
                </Field>
              </div>
              <div className="flex gap-2 sm:col-span-2">
                <PrimaryButton type="submit" disabled={saving}>
                  {saving ? 'Guardando…' : 'Guardar cambios'}
                </PrimaryButton>
                <GhostButton type="button" onClick={() => setEditing(false)}>
                  Cancelar
                </GhostButton>
              </div>
            </form>
          ) : null
        }
      >
        <p className="px-5 py-5 text-sm leading-relaxed text-neutral-600">
          {evento.descripcion || 'Este evento no tiene descripción.'}
        </p>
      </PageGrid>
    </div>
  )
}

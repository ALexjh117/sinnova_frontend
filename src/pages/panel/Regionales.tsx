import { useEffect, useState, type FormEvent } from 'react'
import {
  DataTable,
  Field,
  GhostButton,
  Notice,
  PageGrid,
  PrimaryButton,
  SoloAdmin,
  Td,
  TextInput,
} from '@/components/panel/ui'
import { api, errorMessage } from '@/lib/api'
import { useSession } from '@/lib/session'
import type { Data, Regional } from '@/types/account'

export default function Regionales() {
  return (
    <SoloAdmin>
      <Contenido />
    </SoloAdmin>
  )
}

function Contenido() {
  const { token } = useSession()
  const [lista, setLista] = useState<Regional[]>([])
  const [nombre, setNombre] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [formOpen, setFormOpen] = useState(false)

  useEffect(() => {
    if (!token) return
    api<Data<Regional[]>>('/api/v1/regionales', { token })
      .then((body) => setLista(body.data))
      .catch((cause: unknown) => setError(errorMessage(cause, 'No se pudieron cargar las regionales')))
  }, [token, reload])

  async function crear(event: FormEvent) {
    event.preventDefault()
    if (!token) return
    setError(null)
    setOk(null)

    try {
      await api('/api/v1/regionales', {
        method: 'POST',
        token,
        body: JSON.stringify({ nombre }),
      })
      setNombre('')
      setFormOpen(false)
      setOk('Regional creada')
      setReload((value) => value + 1)
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudo crear la regional'))
    }
  }

  async function guardar(regional: Regional, siguiente: string) {
    if (!token || !siguiente.trim()) return
    setError(null)
    setOk(null)

    try {
      await api(`/api/v1/regionales/${regional.id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ nombre: siguiente.trim() }),
      })
      setOk('Regional actualizada')
      setReload((value) => value + 1)
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudo actualizar la regional'))
    }
  }

  async function estado(regional: Regional) {
    if (!token) return
    setError(null)

    try {
      await api(`/api/v1/regionales/${regional.id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ estado: !regional.estado }),
      })
      setReload((value) => value + 1)
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudo cambiar el estado'))
    }
  }

  const activas = lista.filter((item) => item.estado).length

  return (
    <PageGrid
      title="Regionales"
      actions={
        <PrimaryButton type="button" onClick={() => setFormOpen((value) => !value)}>
          {formOpen ? 'Cerrar' : 'Nueva regional'}
        </PrimaryButton>
      }
      metrics={[
        { label: 'Total', value: String(lista.length) },
        { label: 'Activas', value: String(activas) },
        { label: 'Inactivas', value: String(lista.length - activas) },
      ]}
      notice={<Notice error={error} ok={ok} />}
      form={
        formOpen ? (
          <form className="flex flex-wrap items-end gap-3" onSubmit={crear}>
            <div className="min-w-56 flex-1">
              <Field label="Nombre">
                <TextInput required value={nombre} onChange={(event) => setNombre(event.target.value)} />
              </Field>
            </div>
            <PrimaryButton type="submit">Crear</PrimaryButton>
            <GhostButton type="button" onClick={() => setFormOpen(false)}>
              Cancelar
            </GhostButton>
          </form>
        ) : null
      }
    >
      {lista.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm font-medium text-neutral-500">No hay regionales.</p>
      ) : (
        <DataTable heads={['Nombre', 'Estado', 'Acciones']}>
          {lista.map((regional) => (
            <Fila key={regional.id} regional={regional} onSave={guardar} onEstado={estado} />
          ))}
        </DataTable>
      )}
    </PageGrid>
  )
}

function Fila({
  regional,
  onSave,
  onEstado,
}: {
  regional: Regional
  onSave: (regional: Regional, nombre: string) => void
  onEstado: (regional: Regional) => void
}) {
  const [nombre, setNombre] = useState(regional.nombre)

  return (
    <tr>
      <Td>
        <TextInput value={nombre} onChange={(event) => setNombre(event.target.value)} />
      </Td>
      <Td>{regional.estado ? 'Activa' : 'Inactiva'}</Td>
      <Td>
        <span className="flex gap-2">
          <GhostButton type="button" onClick={() => onSave(regional, nombre)}>
            Guardar
          </GhostButton>
          <GhostButton type="button" onClick={() => onEstado(regional)}>
            {regional.estado ? 'Inactivar' : 'Activar'}
          </GhostButton>
        </span>
      </Td>
    </tr>
  )
}

import { useEffect, useState, type FormEvent } from 'react'
import {
  DataTable,
  Field,
  GhostButton,
  Notice,
  PageGrid,
  PrimaryButton,
  SelectInput,
  SoloAdmin,
  Td,
  TextInput,
} from '@/components/panel/ui'
import { api, errorMessage } from '@/lib/api'
import { useSession } from '@/lib/session'
import type { Centro, Data, Regional } from '@/types/account'

export default function Centros() {
  return (
    <SoloAdmin>
      <Contenido />
    </SoloAdmin>
  )
}

function Contenido() {
  const { token } = useSession()
  const [lista, setLista] = useState<Centro[]>([])
  const [regionales, setRegionales] = useState<Regional[]>([])
  const [nombre, setNombre] = useState('')
  const [idRegional, setIdRegional] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [formOpen, setFormOpen] = useState(false)

  useEffect(() => {
    if (!token) return
    Promise.all([
      api<Data<Centro[]>>('/api/v1/centros', { token }),
      api<Data<Regional[]>>('/api/v1/regionales', { token }),
    ])
      .then(([centros, regs]) => {
        setLista(centros.data)
        setRegionales(regs.data.filter((item) => item.estado))
        setIdRegional((actual) => actual || String(regs.data.find((item) => item.estado)?.id ?? ''))
      })
      .catch((cause: unknown) => setError(errorMessage(cause, 'No se pudieron cargar los centros')))
  }, [token, reload])

  async function crear(event: FormEvent) {
    event.preventDefault()
    if (!token || !idRegional) return
    setError(null)
    setOk(null)

    try {
      await api('/api/v1/centros', {
        method: 'POST',
        token,
        body: JSON.stringify({ nombre, idRegional: Number(idRegional) }),
      })
      setNombre('')
      setFormOpen(false)
      setOk('Centro creado')
      setReload((value) => value + 1)
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudo crear el centro'))
    }
  }

  async function guardar(centro: Centro, siguiente: string) {
    if (!token || !siguiente.trim()) return
    setError(null)

    try {
      await api(`/api/v1/centros/${centro.id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ nombre: siguiente.trim() }),
      })
      setOk('Centro actualizado')
      setReload((value) => value + 1)
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudo actualizar el centro'))
    }
  }

  async function estado(centro: Centro) {
    if (!token) return

    try {
      await api(`/api/v1/centros/${centro.id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ estado: !centro.estado }),
      })
      setReload((value) => value + 1)
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudo cambiar el estado'))
    }
  }

  const activos = lista.filter((item) => item.estado).length

  return (
    <PageGrid
      title="Centros"
      actions={
        <PrimaryButton type="button" onClick={() => setFormOpen((value) => !value)}>
          {formOpen ? 'Cerrar' : 'Nuevo centro'}
        </PrimaryButton>
      }
      metrics={[
        { label: 'Total', value: String(lista.length) },
        { label: 'Activos', value: String(activos) },
        { label: 'Inactivos', value: String(lista.length - activos) },
      ]}
      notice={<Notice error={error} ok={ok} />}
      form={
        formOpen ? (
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={crear}>
            <Field label="Regional">
              <SelectInput value={idRegional} onChange={(event) => setIdRegional(event.target.value)} required>
                {regionales.map((regional) => (
                  <option key={regional.id} value={regional.id}>
                    {regional.nombre}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Nombre">
              <TextInput required value={nombre} onChange={(event) => setNombre(event.target.value)} />
            </Field>
            <div className="flex gap-2">
              <PrimaryButton type="submit">Crear</PrimaryButton>
              <GhostButton type="button" onClick={() => setFormOpen(false)}>
                Cancelar
              </GhostButton>
            </div>
          </form>
        ) : null
      }
    >
      {lista.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm font-medium text-neutral-500">No hay centros.</p>
      ) : (
        <DataTable heads={['Centro', 'Regional', 'Estado', 'Acciones']}>
          {lista.map((centro) => (
            <Fila key={centro.id} centro={centro} onSave={guardar} onEstado={estado} />
          ))}
        </DataTable>
      )}
    </PageGrid>
  )
}

function Fila({
  centro,
  onSave,
  onEstado,
}: {
  centro: Centro
  onSave: (centro: Centro, nombre: string) => void
  onEstado: (centro: Centro) => void
}) {
  const [nombre, setNombre] = useState(centro.nombre)

  return (
    <tr>
      <Td>
        <TextInput value={nombre} onChange={(event) => setNombre(event.target.value)} />
      </Td>
      <Td>{centro.regional?.nombre ?? 'Sin regional'}</Td>
      <Td>{centro.estado ? 'Activo' : 'Inactivo'}</Td>
      <Td>
        <span className="flex gap-2">
          <GhostButton type="button" onClick={() => onSave(centro, nombre)}>
            Guardar
          </GhostButton>
          <GhostButton type="button" onClick={() => onEstado(centro)}>
            {centro.estado ? 'Inactivar' : 'Activar'}
          </GhostButton>
        </span>
      </Td>
    </tr>
  )
}

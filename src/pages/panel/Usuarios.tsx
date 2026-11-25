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
import { TIPOS_DOCUMENTO, type Account, type Data, type Page, type Perfil } from '@/types/account'

const vacio = {
  nombres: '',
  apellidos: '',
  tipoDocumento: 'CC',
  numeroDocumento: '',
  email: '',
  password: '',
  passwordConfirmation: '',
  idPerfil: '',
}

export default function Usuarios() {
  return (
    <SoloAdmin>
      <Contenido />
    </SoloAdmin>
  )
}

function Contenido() {
  const { token } = useSession()
  const [lista, setLista] = useState<Account[]>([])
  const [perfiles, setPerfiles] = useState<Perfil[]>([])
  const [inactivos, setInactivos] = useState(false)
  const [form, setForm] = useState(vacio)
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [editando, setEditando] = useState<Account | null>(null)
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [edicion, setEdicion] = useState({
    nombres: '',
    apellidos: '',
    tipoDocumento: 'CC',
    numeroDocumento: '',
    email: '',
    idPerfil: '',
    password: '',
    passwordConfirmation: '',
  })

  useEffect(() => {
    if (!token) return
    const query = inactivos
      ? `?incluirInactivos=true&page=${page}&perPage=20`
      : `?page=${page}&perPage=20`
    Promise.all([
      api<Page<Account>>(`/api/v1/usuarios${query}`, { token }),
      api<Data<Perfil[]>>('/api/v1/perfiles', { token }),
    ])
      .then(([users, roles]) => {
        setLista(users.data)
        setTotal(users.metadata.total)
        setLastPage(users.metadata.lastPage)
        setPerfiles(roles.data)
        setForm((actual) => ({ ...actual, idPerfil: actual.idPerfil || String(roles.data[0]?.id ?? '') }))
      })
      .catch((cause: unknown) => setError(errorMessage(cause, 'No se pudieron cargar los usuarios')))
  }, [token, inactivos, reload, page])

  async function crear(event: FormEvent) {
    event.preventDefault()
    if (!token) return
    setError(null)
    setOk(null)

    try {
      await api('/api/v1/usuarios', {
        method: 'POST',
        token,
        body: JSON.stringify({ ...form, idPerfil: Number(form.idPerfil) }),
      })
      setForm({ ...vacio, idPerfil: form.idPerfil })
      setFormOpen(false)
      setOk('Usuario creado')
      setPage(1)
      setReload((value) => value + 1)
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudo crear el usuario'))
    }
  }

  function abrirEdicion(user: Account) {
    setFormOpen(false)
    setEditando(user)
    setEdicion({
      nombres: user.nombres,
      apellidos: user.apellidos,
      tipoDocumento: user.tipoDocumento,
      numeroDocumento: user.numeroDocumento,
      email: user.email,
      idPerfil: String(user.perfil?.id ?? ''),
      password: '',
      passwordConfirmation: '',
    })
    setError(null)
    setOk(null)
  }

  async function guardarEdicion(event: FormEvent) {
    event.preventDefault()
    if (!token || !editando) return
    setError(null)
    setOk(null)

    const body: Record<string, string | number> = {
      nombres: edicion.nombres,
      apellidos: edicion.apellidos,
      tipoDocumento: edicion.tipoDocumento,
      numeroDocumento: edicion.numeroDocumento,
      email: edicion.email,
      idPerfil: Number(edicion.idPerfil),
    }

    if (edicion.password) {
      body.password = edicion.password
      body.passwordConfirmation = edicion.passwordConfirmation
    }

    try {
      await api(`/api/v1/usuarios/${editando.id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify(body),
      })
      setEditando(null)
      setOk('Usuario actualizado')
      setReload((value) => value + 1)
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudo actualizar el usuario'))
    }
  }

  async function estado(user: Account) {
    if (!token) return
    setError(null)

    try {
      await api(`/api/v1/usuarios/${user.id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ estado: !user.estado }),
      })
      setReload((value) => value + 1)
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudo cambiar el estado'))
    }
  }

  return (
    <PageGrid
      title="Usuarios"
      actions={
        <PrimaryButton
          type="button"
          onClick={() => {
            setEditando(null)
            setFormOpen((value) => !value)
          }}
        >
          {formOpen ? 'Cerrar' : 'Nuevo usuario'}
        </PrimaryButton>
      }
      metrics={[
        { label: inactivos ? 'Total' : 'Activos', value: String(total) },
        { label: 'Página', value: `${page} de ${lastPage}` },
        { label: 'En pantalla', value: String(lista.length) },
      ]}
      notice={<Notice error={error} ok={ok} />}
      toolbar={
        <label className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-700">
          <input
            type="checkbox"
            checked={inactivos}
            onChange={(event) => {
              setPage(1)
              setInactivos(event.target.checked)
            }}
          />
          Incluir inactivos
        </label>
      }
      form={
        formOpen ? (
          <form className="grid gap-3 border-t border-neutral-100 pt-4 sm:grid-cols-2" onSubmit={crear}>
            <Field label="Nombres">
              <TextInput required value={form.nombres} onChange={(event) => setForm({ ...form, nombres: event.target.value })} />
            </Field>
            <Field label="Apellidos">
              <TextInput required value={form.apellidos} onChange={(event) => setForm({ ...form, apellidos: event.target.value })} />
            </Field>
            <Field label="Tipo de documento">
              <SelectInput value={form.tipoDocumento} onChange={(event) => setForm({ ...form, tipoDocumento: event.target.value })}>
                {TIPOS_DOCUMENTO.map((tipo) => (
                  <option key={tipo}>{tipo}</option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Número">
              <TextInput required value={form.numeroDocumento} onChange={(event) => setForm({ ...form, numeroDocumento: event.target.value })} />
            </Field>
            <Field label="Correo">
              <TextInput required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
            </Field>
            <Field label="Perfil">
              <SelectInput value={form.idPerfil} onChange={(event) => setForm({ ...form, idPerfil: event.target.value })}>
                {perfiles.map((perfil) => (
                  <option key={perfil.id} value={perfil.id}>
                    {perfil.nombre}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Contraseña">
              <TextInput required minLength={8} maxLength={32} type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
            </Field>
            <Field label="Confirmar contraseña">
              <TextInput required minLength={8} maxLength={32} type="password" value={form.passwordConfirmation} onChange={(event) => setForm({ ...form, passwordConfirmation: event.target.value })} />
            </Field>
            <div className="flex gap-2 sm:col-span-2">
              <PrimaryButton type="submit">Crear usuario</PrimaryButton>
              <GhostButton type="button" onClick={() => setFormOpen(false)}>
                Cancelar
              </GhostButton>
            </div>
          </form>
        ) : editando ? (
          <form className="grid gap-3 border-t border-neutral-100 pt-4 sm:grid-cols-2" onSubmit={guardarEdicion}>
            <Field label="Nombres">
              <TextInput required value={edicion.nombres} onChange={(event) => setEdicion({ ...edicion, nombres: event.target.value })} />
            </Field>
            <Field label="Apellidos">
              <TextInput required value={edicion.apellidos} onChange={(event) => setEdicion({ ...edicion, apellidos: event.target.value })} />
            </Field>
            <Field label="Tipo de documento">
              <SelectInput value={edicion.tipoDocumento} onChange={(event) => setEdicion({ ...edicion, tipoDocumento: event.target.value })}>
                {TIPOS_DOCUMENTO.map((tipo) => (
                  <option key={tipo}>{tipo}</option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Número">
              <TextInput required value={edicion.numeroDocumento} onChange={(event) => setEdicion({ ...edicion, numeroDocumento: event.target.value })} />
            </Field>
            <Field label="Correo">
              <TextInput required type="email" value={edicion.email} onChange={(event) => setEdicion({ ...edicion, email: event.target.value })} />
            </Field>
            <Field label="Perfil">
              <SelectInput value={edicion.idPerfil} onChange={(event) => setEdicion({ ...edicion, idPerfil: event.target.value })}>
                {perfiles.map((perfil) => (
                  <option key={perfil.id} value={perfil.id}>
                    {perfil.nombre}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Nueva contraseña">
              <TextInput minLength={8} maxLength={32} type="password" value={edicion.password} onChange={(event) => setEdicion({ ...edicion, password: event.target.value })} />
            </Field>
            <Field label="Confirmar contraseña">
              <TextInput minLength={8} maxLength={32} type="password" value={edicion.passwordConfirmation} onChange={(event) => setEdicion({ ...edicion, passwordConfirmation: event.target.value })} />
            </Field>
            <div className="flex gap-2 sm:col-span-2">
              <PrimaryButton type="submit">Guardar cambios</PrimaryButton>
              <GhostButton type="button" onClick={() => setEditando(null)}>
                Cancelar
              </GhostButton>
            </div>
          </form>
        ) : null
      }
      footer={
        lastPage > 1 ? (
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
      {lista.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm font-medium text-neutral-500">No hay usuarios en este centro.</p>
      ) : (
        <DataTable heads={['Usuario', 'Correo', 'Perfil', 'Estado', 'Acciones']}>
          {lista.map((user) => (
            <tr key={user.id}>
              <Td className="font-bold">{user.fullName}</Td>
              <Td>{user.email}</Td>
              <Td>{user.perfil?.nombre ?? 'Sin perfil'}</Td>
              <Td>{user.estado ? 'Activo' : 'Inactivo'}</Td>
              <Td>
                <span className="flex gap-2">
                  <GhostButton type="button" onClick={() => abrirEdicion(user)}>
                    Editar
                  </GhostButton>
                  <GhostButton type="button" onClick={() => estado(user)}>
                    {user.estado ? 'Inactivar' : 'Activar'}
                  </GhostButton>
                </span>
              </Td>
            </tr>
          ))}
        </DataTable>
      )}
    </PageGrid>
  )
}

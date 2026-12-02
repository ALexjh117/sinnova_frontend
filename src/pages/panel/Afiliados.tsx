import { useEffect, useRef, useState, type FormEvent } from 'react'
import Swal from 'sweetalert2'
import {
  DataTable,
  Field,
  GhostButton,
  Notice,
  PrimaryButton,
  SelectInput,
  SoloAdmin,
  Td,
  TextInput,
} from '@/components/panel/ui'
import { api, errorMessage } from '@/lib/api'
import { useSession } from '@/lib/session'
import { TIPOS_DOCUMENTO, type Afiliado, type Data, type ImportacionAfiliados, type Page } from '@/types/account'

const vacio = {
  tipoDocumento: 'CC',
  numeroDocumento: '',
  nombres: '',
  apellidos: '',
  correo: '',
  telefono: '',
  cargo: '',
}

export default function Afiliados() {
  return (
    <SoloAdmin>
      <Contenido />
    </SoloAdmin>
  )
}

function Contenido() {
  const { token, user } = useSession()
  const fileRef = useRef<HTMLInputElement>(null)
  const [lista, setLista] = useState<Afiliado[]>([])
  const [q, setQ] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(vacio)
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    if (!token) return
    const params = new URLSearchParams({ page: String(page), perPage: '10' })
    if (busqueda) params.set('q', busqueda)

    api<Page<Afiliado>>(`/api/v1/afiliados?${params}`, { token })
      .then((body) => {
        setLista(body.data)
        setTotal(body.metadata.total)
        setLastPage(body.metadata.lastPage)
      })
      .catch((cause: unknown) => setError(errorMessage(cause, 'No se pudieron cargar los afiliados')))
  }, [token, page, busqueda, reload])

  async function importar(event: FormEvent) {
    event.preventDefault()
    if (!token) return
    const archivo = fileRef.current?.files?.[0]
    if (!archivo) {
      setError('Elige el Excel de afiliados')
      return
    }

    setBusy(true)
    setError(null)
    setOk(null)

    try {
      const body = new FormData()
      body.append('archivo', archivo)
      if (user?.centro?.id) {
        body.append('idCformacion', String(user.centro.id))
      }

      const response = await api<Data<ImportacionAfiliados> & { message?: string }>(
        '/api/v1/afiliados/importar',
        {
          method: 'POST',
          token,
          body,
        },
      )

      const mensaje =
        response.message ??
        `Importados: ${response.data.creados} nuevos, ${response.data.actualizados} actualizados.`

      setOk(mensaje)
      if (fileRef.current) fileRef.current.value = ''
      setPage(1)
      setReload((value) => value + 1)

      await Swal.fire({
        icon: 'success',
        title: 'Importación lista',
        html: `
          <p>${mensaje}</p>
          <p style="margin-top:8px;font-size:14px;color:#525252">
            Nuevos: <b>${response.data.creados}</b> ·
            Actualizados: <b>${response.data.actualizados}</b> ·
            Omitidos: <b>${response.data.omitidos}</b>
          </p>
        `,
        confirmButtonText: 'Entendido',
        confirmButtonColor: '#b91c1c',
      })
    } catch (cause) {
      const mensaje = errorMessage(cause, 'No se pudo importar el Excel')
      setError(mensaje)
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo importar',
        text: mensaje,
        confirmButtonText: 'Cerrar',
        confirmButtonColor: '#b91c1c',
      })
    } finally {
      setBusy(false)
    }
  }

  async function crearManual(event: FormEvent) {
    event.preventDefault()
    if (!token) return
    setBusy(true)
    setError(null)
    setOk(null)

    try {
      const payload: Record<string, string | number> = {
        tipoDocumento: form.tipoDocumento,
        numeroDocumento: form.numeroDocumento.trim(),
        nombres: form.nombres.trim(),
        apellidos: form.apellidos.trim(),
      }
      if (form.correo.trim()) payload.correo = form.correo.trim()
      if (form.telefono.trim()) payload.telefono = form.telefono.trim()
      if (form.cargo.trim()) payload.cargo = form.cargo.trim()
      if (user?.centro?.id) payload.idCformacion = user.centro.id

      const response = await api<Data<Afiliado>>('/api/v1/afiliados', {
        method: 'POST',
        token,
        body: JSON.stringify(payload),
      })

      setForm(vacio)
      setFormOpen(false)
      setPage(1)
      setReload((value) => value + 1)
      setOk(`${response.data.fullName} quedó en la lista de afiliados`)

      await Swal.fire({
        icon: 'success',
        title: 'Afiliado agregado',
        text: `${response.data.fullName} (${response.data.tipoDocumento} ${response.data.numeroDocumento}) ya puede registrar asistencia.`,
        confirmButtonText: 'Listo',
        confirmButtonColor: '#b91c1c',
      })
    } catch (cause) {
      const mensaje = errorMessage(cause, 'No se pudo agregar el afiliado')
      setError(mensaje)
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo agregar',
        text: mensaje,
        confirmButtonText: 'Cerrar',
        confirmButtonColor: '#b91c1c',
      })
    } finally {
      setBusy(false)
    }
  }

  async function desactivar(afiliado: Afiliado) {
    if (!token) return
    const confirmacion = await Swal.fire({
      icon: 'warning',
      title: '¿Desactivar afiliado?',
      text: `${afiliado.fullName} ya no podrá registrar asistencia.`,
      showCancelButton: true,
      confirmButtonText: 'Sí, desactivar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#b91c1c',
    })
    if (!confirmacion.isConfirmed) return

    setError(null)
    setOk(null)
    try {
      await api(`/api/v1/afiliados/${afiliado.id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ estado: false }),
      })
      setOk(`${afiliado.fullName} quedó inactivo`)
      setReload((value) => value + 1)
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudo desactivar el afiliado'))
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-neutral-950">Afiliados</h2>
          <p className="mt-1 text-sm font-medium text-neutral-600">
            Sube el Excel del sindicato o agrega uno a uno si falta alguien. Solo estas cédulas pueden registrar asistencia.
          </p>
        </div>
        <PrimaryButton
          type="button"
          onClick={() => {
            setFormOpen((value) => !value)
            setError(null)
            setOk(null)
          }}
        >
          {formOpen ? 'Cerrar formulario' : 'Agregar afiliado'}
        </PrimaryButton>
      </div>

      <Notice error={error} ok={ok} />

      {formOpen && (
        <form
          className="grid gap-3 rounded-2xl bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.04)] sm:grid-cols-2"
          onSubmit={(event) => void crearManual(event)}
        >
          <Field label="Tipo de documento">
            <SelectInput
              value={form.tipoDocumento}
              onChange={(event) => setForm({ ...form, tipoDocumento: event.target.value })}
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
              value={form.numeroDocumento}
              onChange={(event) => setForm({ ...form, numeroDocumento: event.target.value })}
            />
          </Field>
          <Field label="Nombres">
            <TextInput
              required
              value={form.nombres}
              onChange={(event) => setForm({ ...form, nombres: event.target.value })}
            />
          </Field>
          <Field label="Apellidos">
            <TextInput
              required
              value={form.apellidos}
              onChange={(event) => setForm({ ...form, apellidos: event.target.value })}
            />
          </Field>
          <Field label="Correo (opcional)">
            <TextInput
              type="email"
              value={form.correo}
              onChange={(event) => setForm({ ...form, correo: event.target.value })}
            />
          </Field>
          <Field label="Teléfono (opcional)">
            <TextInput
              value={form.telefono}
              onChange={(event) => setForm({ ...form, telefono: event.target.value })}
            />
          </Field>
          <Field label="Cargo (opcional)">
            <TextInput
              value={form.cargo}
              onChange={(event) => setForm({ ...form, cargo: event.target.value })}
            />
          </Field>
          <div className="flex items-end">
            <PrimaryButton type="submit" disabled={busy} className="w-full">
              {busy ? 'Guardando…' : 'Guardar afiliado'}
            </PrimaryButton>
          </div>
        </form>
      )}

      <form
        className="grid gap-3 rounded-2xl bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.04)] sm:grid-cols-[1fr_auto]"
        onSubmit={(event) => void importar(event)}
      >
        <Field label="Excel de afiliados (.xlsx)">
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="block w-full text-sm font-medium text-neutral-700 file:mr-3 file:rounded-xl file:border-0 file:bg-neutral-950 file:px-3 file:py-2 file:text-sm file:font-bold file:text-white"
          />
        </Field>
        <div className="flex items-end">
          <PrimaryButton type="submit" disabled={busy}>
            {busy ? 'Importando…' : 'Importar Excel'}
          </PrimaryButton>
        </div>
        <p className="sm:col-span-2 text-sm font-medium text-neutral-600">
          Columnas esperadas: APELLIDOS, NOMBRE, CEDULA (y opcionalmente GENERO, CORREO, TELEFONO, CENTRO DE FORMACION, CARGO).
        </p>
      </form>

      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          setPage(1)
          setBusqueda(q.trim())
        }}
      >
        <TextInput
          placeholder="Buscar por nombre o cédula"
          value={q}
          onChange={(event) => setQ(event.target.value)}
        />
        <PrimaryButton type="submit">Buscar</PrimaryButton>
        {busqueda && (
          <GhostButton
            type="button"
            onClick={() => {
              setQ('')
              setBusqueda('')
              setPage(1)
            }}
          >
            Limpiar
          </GhostButton>
        )}
      </form>

      <section className="overflow-hidden rounded-2xl bg-white shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
        {lista.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm font-medium text-neutral-600">
            Todavía no hay afiliados cargados. Importa el Excel o agrega uno manualmente.
          </p>
        ) : (
          <>
            <ul className="divide-y divide-neutral-100 md:hidden">
              {lista.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-neutral-950">{item.fullName}</p>
                    <p className="text-sm font-medium text-neutral-600">
                      {item.tipoDocumento} {item.numeroDocumento}
                    </p>
                  </div>
                  {item.estado && (
                    <GhostButton type="button" onClick={() => void desactivar(item)}>
                      Desactivar
                    </GhostButton>
                  )}
                </li>
              ))}
            </ul>
            <div className="hidden md:block">
              <DataTable heads={['Nombre', 'Documento', 'Centro', 'Cargo', '']}>
                {lista.map((item) => (
                  <tr key={item.id}>
                    <Td className="font-bold text-neutral-950">{item.fullName}</Td>
                    <Td>
                      {item.tipoDocumento} {item.numeroDocumento}
                    </Td>
                    <Td>{item.centro?.nombre ?? item.centroNombre ?? '—'}</Td>
                    <Td>{item.cargo ?? '—'}</Td>
                    <Td>
                      {item.estado ? (
                        <GhostButton type="button" onClick={() => void desactivar(item)}>
                          Desactivar
                        </GhostButton>
                      ) : (
                        <span className="text-sm font-medium text-neutral-500">Inactivo</span>
                      )}
                    </Td>
                  </tr>
                ))}
              </DataTable>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 px-4 py-3">
              <p className="text-sm font-medium text-neutral-600">
                {total} afiliado{total === 1 ? '' : 's'} · Página {page} de {lastPage}
              </p>
              <div className="flex items-center gap-2">
                <GhostButton type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Anterior
                </GhostButton>
                <span className="grid size-8 place-items-center rounded-lg bg-red-sinova text-sm font-bold text-white">
                  {page}
                </span>
                <GhostButton
                  type="button"
                  disabled={page >= lastPage}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Siguiente
                </GhostButton>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  )
}

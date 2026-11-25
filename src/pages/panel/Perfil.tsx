import { useState, type FormEvent } from 'react'
import { Field, Notice, PrimaryButton, TextInput } from '@/components/panel/ui'
import { api, errorMessage } from '@/lib/api'
import { useSession } from '@/lib/session'

export default function Perfil() {
  const { user, token } = useSession()
  const [actual, setActual] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  if (!user) return null

  const filas = [
    ['Nombre', user.fullName],
    ['Documento', `${user.tipoDocumento} ${user.numeroDocumento}`],
    ['Correo', user.email],
    ['Perfil', user.perfil?.nombre ?? 'Sin perfil'],
    ['Regional', user.regional?.nombre ?? 'Sin regional'],
    ['Centro de formación', user.centro?.nombre ?? 'Sin centro'],
    ['Estado', user.estado ? 'Activa' : 'Inactiva'],
  ]

  async function cambiar(event: FormEvent) {
    event.preventDefault()
    if (!token) return
    setError(null)
    setOk(null)
    setPending(true)

    try {
      await api('/api/v1/account/password', {
        method: 'PATCH',
        token,
        body: JSON.stringify({
          currentPassword: actual,
          password,
          passwordConfirmation,
        }),
      })
      setActual('')
      setPassword('')
      setPasswordConfirmation('')
      setOk('Contraseña actualizada')
    } catch (cause) {
      setError(errorMessage(cause, 'No se pudo cambiar la contraseña'))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="grid max-w-3xl gap-4 lg:grid-cols-2">
      <section className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
        <div className="flex items-center gap-4">
          <span className="grid size-14 place-items-center rounded-full bg-neutral-900 text-sm font-bold text-white">
            {user.initials}
          </span>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">{user.fullName}</h2>
            <p className="text-sm font-medium text-neutral-500">{user.perfil?.nombre}</p>
          </div>
        </div>
        <dl className="mt-6 divide-y divide-neutral-100">
          {filas.map(([label, value]) => (
            <div key={label} className="grid grid-cols-[140px_1fr] gap-3 py-3 text-sm">
              <dt className="font-semibold text-neutral-400">{label}</dt>
              <dd className="font-semibold text-neutral-900">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
        <h2 className="text-xl font-extrabold tracking-tight">Contraseña</h2>
        <p className="mt-1 text-sm font-medium text-neutral-500">
          Usa la contraseña actual para elegir una nueva. Mínimo 8 caracteres.
        </p>
        <form className="mt-5 space-y-3" onSubmit={cambiar}>
          <Notice error={error} ok={ok} />
          <Field label="Contraseña actual">
            <TextInput
              required
              type="password"
              autoComplete="current-password"
              value={actual}
              onChange={(event) => setActual(event.target.value)}
            />
          </Field>
          <Field label="Nueva contraseña">
            <TextInput
              required
              minLength={8}
              maxLength={32}
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
          <Field label="Confirmar contraseña">
            <TextInput
              required
              minLength={8}
              maxLength={32}
              type="password"
              autoComplete="new-password"
              value={passwordConfirmation}
              onChange={(event) => setPasswordConfirmation(event.target.value)}
            />
          </Field>
          <PrimaryButton type="submit" disabled={pending}>
            {pending ? 'Guardando…' : 'Cambiar contraseña'}
          </PrimaryButton>
        </form>
      </section>
    </div>
  )
}

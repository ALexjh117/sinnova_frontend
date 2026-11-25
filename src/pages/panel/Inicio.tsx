import { useEffect, useState, type ReactNode } from 'react'
import {
  CalendarBlank,
  CalendarCheck,
  Certificate,
  CheckCircle,
  UsersThree,
} from '@phosphor-icons/react'
import { Link } from 'react-router-dom'
import { collectPages, errorMessage } from '@/lib/api'
import { ESTADO } from '@/lib/estado'
import { formatFecha, formatHora, mesActual } from '@/lib/fecha'
import { useSession } from '@/lib/session'
import type { Evento, EventoEstado } from '@/types/account'

const numero = new Intl.NumberFormat('es-CO')
const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

const TONOS: Record<EventoEstado, string> = {
  programado: '#38bdf8',
  en_curso: '#22c55e',
  cerrado: '#E10613',
  cancelado: '#a3a3a3',
}

export default function Inicio() {
  const { token, user } = useSession()
  const [eventos, setEventos] = useState<Evento[]>([])
  const [cerrados, setCerrados] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }

    let active = true

    collectPages<Evento>('/api/v1/eventos', token)
      .then((lista) => {
        if (!active) return
        setEventos(lista)
        setCerrados(lista.filter((evento) => evento.estado === 'cerrado').length)
      })
      .catch((cause: unknown) => {
        if (!active) return
        setError(errorMessage(cause, 'No se pudieron cargar los eventos'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [token])

  const mes = mesActual()
  const delMes = eventos.filter((evento) => evento.fecha?.startsWith(mes)).length
  const enCurso = eventos.filter((evento) => evento.estado === 'en_curso').length
  const programados = eventos.filter((evento) => evento.estado === 'programado').length
  const nombre = user?.nombres.split(' ')[0] ?? 'bienvenido'
  const proximos = eventos
    .filter((evento) => evento.estado === 'en_curso' || evento.estado === 'programado')
    .sort((a, b) => (a.fecha ?? '').localeCompare(b.fecha ?? ''))
    .slice(0, 3)
  const actividad = [...eventos]
    .sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? ''))
    .slice(0, 3)
  const porDia = contarPorDia(eventos)
  const porEstado: { estado: EventoEstado; total: number }[] = [
    { estado: 'programado', total: programados },
    { estado: 'en_curso', total: enCurso },
    { estado: 'cerrado', total: eventos.filter((evento) => evento.estado === 'cerrado').length },
    { estado: 'cancelado', total: eventos.filter((evento) => evento.estado === 'cancelado').length },
  ]

  const accesos = [
    { to: '/panel/asistencia', label: 'Registrar asistencia', icon: CalendarCheck },
    { to: '/panel/eventos', label: 'Ver eventos', icon: CalendarBlank },
    { to: '/panel/constancias', label: 'Emitir constancias', icon: Certificate },
    user?.isAdmin
      ? { to: '/panel/usuarios', label: 'Gestionar usuarios', icon: UsersThree }
      : { to: '/panel/perfil', label: 'Ver perfil', icon: UsersThree },
  ]

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-extrabold tracking-tight text-neutral-950">Panel</h2>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-neutral-950 px-5 py-5 text-white sm:px-6">
        <div>
          <p className="text-xl font-extrabold tracking-tight sm:text-2xl">Bienvenido, {nombre}</p>
          <p className="mt-1 text-sm font-medium text-white/70">
            {loading
              ? 'Cargando el centro…'
              : `${cuenta(enCurso, 'en curso', 'en curso')} · ${cuenta(programados, 'programado', 'programados')}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/panel/eventos" className="rounded-full bg-white/10 px-4 py-2 text-sm font-bold">
            Eventos
          </Link>
          <Link to="/panel/asistencia" className="rounded-full bg-red-sinova px-4 py-2 text-sm font-bold">
            Registrar asistencia
          </Link>
        </div>
      </section>

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700" role="alert">
          {error}
        </p>
      )}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Resumen">
        <Stat icon={CalendarBlank} tone="bg-red-50 text-red-sinova" label="Eventos este mes" value={loading ? null : delMes} />
        <Stat icon={CalendarCheck} tone="bg-emerald-50 text-emerald-600" label="En curso" value={loading ? null : enCurso} />
        <Stat icon={Certificate} tone="bg-amber-50 text-amber-600" label="Programados" value={loading ? null : programados} />
        <Stat icon={CheckCircle} tone="bg-red-sinova text-white" label="Cerrados" value={loading ? null : cerrados} />
      </section>

      <section className="grid gap-3 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <Card titulo="Por día" detalle="Semana en curso">
          <Barras valores={porDia} />
        </Card>
        <Card titulo="Últimos eventos" detalle={etiquetaMes(mes)}>
          {loading ? (
            <div className="h-40 animate-pulse rounded-xl bg-neutral-100" />
          ) : actividad.length === 0 ? (
            <p className="py-10 text-center text-sm font-medium text-neutral-500">Todavía no hay eventos en este centro.</p>
          ) : (
            <ul className="space-y-3">
              {actividad.map((evento) => (
                <li key={evento.id}>
                  <Link to={`/panel/eventos/${evento.id}`} className="flex items-center justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold">{evento.nombre}</span>
                      <span className="text-xs font-medium text-neutral-500">
                        {formatFecha(evento.fecha)} · {formatHora(evento.horaInicio)}
                      </span>
                    </span>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${ESTADO[evento.estado].className}`}>
                      {ESTADO[evento.estado].label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card titulo="Por estado" detalle="Últimos cargados">
          <Donut partes={porEstado} />
        </Card>
      </section>

      <section className="grid gap-3 xl:grid-cols-3">
        <Card
          titulo="Próximos eventos"
          action={{ to: '/panel/eventos', label: 'Ver todos' }}
        >
          {proximos.length === 0 ? (
            <p className="text-sm font-medium text-neutral-500">No hay eventos programados ni en curso.</p>
          ) : (
            <ul className="space-y-3">
              {proximos.map((evento) => (
                <li key={evento.id}>
                  <Link to={`/panel/eventos/${evento.id}`} className="block">
                    <span className="block truncate text-sm font-bold">{evento.nombre}</span>
                    <span className="text-xs font-medium text-neutral-500">
                      {formatFecha(evento.fecha)} · {evento.lugar || 'Sin lugar'}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card titulo="Actividad reciente" action={{ to: '/panel/eventos', label: 'Ver todos' }}>
          {actividad.length === 0 ? (
            <p className="text-sm font-medium text-neutral-500">Sin movimientos recientes.</p>
          ) : (
            <ul className="space-y-3">
              {actividad.map((evento) => (
                <li key={evento.id} className="text-sm">
                  <span className="font-bold">{ESTADO[evento.estado].label}</span>
                  <span className="text-neutral-500"> · {evento.nombre}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card titulo="Accesos rápidos">
          <div className="grid grid-cols-2 gap-2">
            {accesos.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-xl bg-neutral-50 px-3 py-3 text-sm font-bold transition hover:bg-red-50"
              >
                <item.icon size={18} weight="fill" className="mb-2 text-red-sinova" />
                {item.label}
              </Link>
            ))}
          </div>
        </Card>
      </section>
    </div>
  )
}

function Card({
  titulo,
  detalle,
  action,
  children,
}: {
  titulo: string
  detalle?: string
  action?: { to: string; label: string }
  children: ReactNode
}) {
  return (
    <article className="rounded-2xl bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
      <header className="mb-4 flex items-center justify-between gap-3">
        <h3 className="font-extrabold tracking-tight">{titulo}</h3>
        {action ? (
          <Link to={action.to} className="rounded-full border border-red-100 px-3 py-1 text-xs font-bold text-red-sinova">
            {action.label}
          </Link>
        ) : (
          detalle && <span className="text-xs font-semibold text-neutral-400">{detalle}</span>
        )}
      </header>
      {children}
    </article>
  )
}

function Stat({
  icon: Icon,
  tone,
  label,
  value,
}: {
  icon: typeof CalendarBlank
  tone: string
  label: string
  value: number | null
}) {
  return (
    <article className="rounded-2xl bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold text-neutral-500">{label}</p>
        <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${tone}`}>
          <Icon size={18} weight="fill" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-extrabold tracking-tight tabular-nums">
        {value === null ? <span className="inline-block h-7 w-12 animate-pulse rounded bg-neutral-100" /> : numero.format(value)}
      </p>
    </article>
  )
}

function Barras({ valores }: { valores: number[] }) {
  const maximo = Math.max(...valores, 1)

  return (
    <div className="flex h-40 items-end gap-2">
      {valores.map((valor, index) => (
        <div key={DIAS[index]} className="flex flex-1 flex-col items-center gap-2">
          <div className="flex h-32 w-full items-end rounded-lg bg-neutral-100">
            <div
              className="w-full rounded-lg bg-red-sinova"
              style={{ height: `${Math.max((valor / maximo) * 100, valor ? 8 : 0)}%` }}
            />
          </div>
          <span className="text-[11px] font-bold text-neutral-400">{DIAS[index]}</span>
        </div>
      ))}
    </div>
  )
}

function Donut({ partes }: { partes: { estado: EventoEstado; total: number }[] }) {
  const suma = partes.reduce((total, parte) => total + parte.total, 0)
  const radio = 36
  const circunferencia = 2 * Math.PI * radio
  let recorrido = 0

  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 100 100" className="size-28 shrink-0" aria-hidden="true">
        <circle cx="50" cy="50" r={radio} fill="none" stroke="#f3f4f6" strokeWidth="12" />
        {suma > 0 &&
          partes.map((parte) => {
            const largo = (parte.total / suma) * circunferencia
            const circulo = (
              <circle
                key={parte.estado}
                cx="50"
                cy="50"
                r={radio}
                fill="none"
                stroke={TONOS[parte.estado]}
                strokeWidth="12"
                strokeDasharray={`${largo} ${circunferencia - largo}`}
                strokeDashoffset={-recorrido}
                transform="rotate(-90 50 50)"
              />
            )
            recorrido += largo
            return circulo
          })}
      </svg>
      <ul className="space-y-1.5 text-xs font-semibold">
        {partes.map((parte) => (
          <li key={parte.estado} className="flex items-center gap-2">
            <span className="size-2 rounded-full" style={{ background: TONOS[parte.estado] }} />
            <span className="text-neutral-500">{ESTADO[parte.estado].label}</span>
            <span className="ml-auto tabular-nums">{parte.total}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function cuenta(total: number, singular: string, plural: string) {
  return `${numero.format(total)} ${total === 1 ? singular : plural}`
}

function etiquetaMes(valor: string) {
  const [year, month] = valor.split('-').map(Number)
  return new Intl.DateTimeFormat('es-CO', { month: 'short', year: 'numeric' }).format(
    new Date(year, month - 1, 1),
  )
}

function contarPorDia(eventos: Evento[]) {
  const hoy = new Date()
  const lunes = new Date(hoy)
  const desplazamiento = (hoy.getDay() + 6) % 7
  lunes.setDate(hoy.getDate() - desplazamiento)
  lunes.setHours(0, 0, 0, 0)
  const domingo = new Date(lunes)
  domingo.setDate(lunes.getDate() + 7)

  const valores = [0, 0, 0, 0, 0, 0, 0]
  for (const evento of eventos) {
    if (!evento.fecha) continue
    const [year, month, day] = evento.fecha.split('-').map(Number)
    const fecha = new Date(year, month - 1, day)
    if (fecha < lunes || fecha >= domingo) continue
    const indice = (fecha.getDay() + 6) % 7
    valores[indice] += 1
  }
  return valores
}

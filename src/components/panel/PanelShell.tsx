import { useState } from 'react'
import {
  Buildings,
  CalendarBlank,
  CaretDown,
  Certificate,
  GearSix,
  House,
  IdentificationCard,
  List,
  MapPin,
  ShieldCheck,
  SignOut,
  UserCircle,
  UserCheck,
  UsersThree,
  X,
} from '@phosphor-icons/react'
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { SindesenaLogo, SinovaWordmark } from '@/components/brand/BrandMarks'
import fabrica from '@/assets/brand/logo-fabrica-oscuro.png'
import { CornerSwooshes } from '@/components/panel/CornerSwooshes'
import { cn } from '@/lib/cn'
import { useSession } from '@/lib/session'

const NAV = [
  { to: '/panel', label: 'Inicio', icon: House, end: true },
  { to: '/panel/eventos', label: 'Eventos', icon: CalendarBlank, end: false },
  { to: '/panel/asistencia', label: 'Asistencia', icon: UserCheck, end: false },
  { to: '/panel/constancias', label: 'Constancias', icon: Certificate, end: false },
] as const

const ADMIN = [
  { to: '/panel/regionales', label: 'Regionales', icon: MapPin },
  { to: '/panel/centros', label: 'Centros de Formación', icon: Buildings },
  { to: '/panel/afiliados', label: 'Afiliados', icon: IdentificationCard },
  { to: '/panel/usuarios', label: 'Usuarios', icon: UsersThree },
] as const

export default function PanelShell() {
  const { user, ready, logout } = useSession()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const [adminOpen, setAdminOpen] = useState(true)

  if (!ready) return <PanelWait />
  if (!user) return <Navigate to="/iniciar-sesion" replace />

  async function salir() {
    await logout()
    navigate('/iniciar-sesion', { replace: true })
  }

  return (
    <div className="relative flex h-dvh overflow-hidden bg-[#f7f2f3] text-neutral-900">
      <CornerSwooshes />

      {open && (
        <button
          type="button"
          className="absolute inset-0 z-30 bg-neutral-950/40 lg:hidden"
          aria-label="Cerrar menú"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={cn(
          'absolute inset-y-0 left-0 z-40 flex w-[272px] flex-col overflow-hidden border-r border-neutral-200/80 bg-white transition-transform lg:static lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-start justify-between gap-2 px-4 pt-5 pb-4">
          <div className="min-w-0 space-y-3">
            <div className="flex items-center gap-2.5">
              <img src={fabrica} alt="Fábrica de Software" className="h-9 w-auto max-w-[42%] object-contain" />
              <span className="h-8 w-px shrink-0 bg-neutral-200" aria-hidden="true" />
              <SindesenaLogo className="h-10 max-w-[52%] object-contain" />
            </div>
            <SinovaWordmark size="sm" />
          </div>
          <button
            type="button"
            className="rounded-lg p-1 text-neutral-500 lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Cerrar menú"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        <nav className="panel-scroll flex-1 space-y-1 overflow-y-auto px-3" aria-label="Principal">
          {NAV.map((item) => (
            <SideLink key={item.to} {...item} onNavigate={() => setOpen(false)} />
          ))}

          {user.isAdmin && (
            <div className="pt-2">
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-neutral-600 transition hover:bg-neutral-50"
                aria-expanded={adminOpen}
                onClick={() => setAdminOpen((value) => !value)}
              >
                <GearSix size={20} weight="bold" />
                <span className="flex-1 text-left">Administración</span>
                <CaretDown
                  size={14}
                  weight="bold"
                  className={cn('transition', adminOpen && 'rotate-180')}
                />
              </button>
              {adminOpen && (
                <div className="mt-1 space-y-1 pl-3">
                  {ADMIN.map((item) => (
                    <SideLink key={item.to} {...item} end={false} onNavigate={() => setOpen(false)} />
                  ))}
                </div>
              )}
            </div>
          )}
        </nav>

        <div className="space-y-1 px-3 pt-2 pb-4">
          <SideLink to="/panel/perfil" label="Perfil" icon={UserCircle} end={false} onNavigate={() => setOpen(false)} />
          <button
            type="button"
            onClick={salir}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-neutral-600 transition hover:bg-red-50 hover:text-red-sinova"
          >
            <SignOut size={20} weight="bold" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <button
            type="button"
            className="grid size-10 place-items-center rounded-xl border border-neutral-200 bg-white lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Abrir menú"
          >
            <List size={20} weight="bold" />
          </button>

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-extrabold tracking-tight text-neutral-950 sm:text-xl">
              Hola, {user.fullName}
            </h1>
            <p className="hidden text-sm font-medium text-neutral-500 sm:block">Bienvenido al sistema de Asistencia SENA</p>
          </div>

          <div className="hidden items-center gap-4 text-sm font-semibold text-neutral-700 xl:flex">
            {user.regional && (
              <span className="inline-flex items-center gap-2">
                <MapPin size={18} weight="fill" className="text-red-sinova" />
                <span>
                  <span className="block text-[10px] font-bold tracking-wide text-neutral-400 uppercase">Regional</span>
                  {user.regional.nombre}
                </span>
              </span>
            )}
            {user.centro && (
              <span className="inline-flex items-center gap-2 border-l border-neutral-200 pl-4">
                <Buildings size={18} weight="fill" className="text-red-sinova" />
                <span>
                  <span className="block text-[10px] font-bold tracking-wide text-neutral-400 uppercase">Centro de Formación</span>
                  {user.centro.nombre}
                </span>
              </span>
            )}
            <span className="inline-flex items-center gap-2 border-l border-neutral-200 pl-4">
              <ShieldCheck size={18} weight="fill" className="text-red-sinova" />
              {user.perfil?.nombre ?? 'Usuario'}
            </span>
          </div>

          <div className="relative">
            <button
              type="button"
              className="flex items-center gap-1 rounded-full"
              aria-expanded={menu}
              aria-label="Cuenta"
              onClick={() => setMenu((value) => !value)}
            >
              <span className="grid size-10 place-items-center rounded-full bg-neutral-900 text-xs font-bold text-white">
                {user.initials}
              </span>
              <CaretDown size={12} weight="bold" className="text-neutral-500" />
            </button>
            {menu && (
              <div className="absolute right-0 z-20 mt-2 w-44 rounded-xl border border-neutral-200 bg-white p-1 shadow-[0_12px_30px_rgba(15,23,42,0.12)]">
                <NavLink
                  to="/panel/perfil"
                  className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-neutral-50"
                  onClick={() => setMenu(false)}
                >
                  Perfil
                </NavLink>
                <button
                  type="button"
                  className="block w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-sinova hover:bg-red-50"
                  onClick={salir}
                >
                  Cerrar sesión
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="panel-scroll min-h-0 flex-1 overflow-y-auto px-4 pt-1 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-8 lg:px-8">
          <div className="panel-rise">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

function SideLink({
  to,
  label,
  icon: Icon,
  end,
  onNavigate,
}: {
  to: string
  label: string
  icon: typeof House
  end: boolean
  onNavigate: () => void
}) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition',
          isActive
            ? 'bg-red-sinova text-white shadow-[0_8px_16px_rgba(225,6,19,0.28)]'
            : 'text-neutral-600 hover:bg-neutral-50',
        )
      }
    >
      <Icon size={20} weight="bold" />
      {label}
    </NavLink>
  )
}

function PanelWait() {
  return (
    <div className="grid min-h-dvh place-items-center bg-white">
      <SinovaWordmark size="sm" />
    </div>
  )
}

import { useState } from 'react'
import { House, List, User } from '@phosphor-icons/react'
import { Link, useLocation } from 'react-router-dom'
import { SindesenaLogo, SinovaWordmark } from '@/components/brand/BrandMarks'
import fabrica from '@/assets/brand/logo-fabrica-oscuro.png'
import { NAV_LINKS } from '@/lib/constants'
import { cn } from '@/lib/cn'

function resolveHref(href: string) {
  if (href.startsWith('/')) return href
  return `/${href}`
}

export function Navbar() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const onTeam = location.pathname === '/equipo'

  return (
    <header className="absolute inset-x-0 top-0 z-50">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[100px] bg-gradient-to-b from-white via-white/75 to-transparent"
        aria-hidden="true"
      />

      <div
        className="pointer-events-none absolute top-0 right-0 hidden h-[130px] w-[200px] lg:block"
        aria-hidden="true"
      >
        <svg viewBox="0 0 200 130" className="h-full w-full">
          <path fill="#E10613" d="M70 0c70 8 110 36 130 78V0H70Z" />
          <path fill="#E10613" d="M40 0c80 18 120 50 160 90-20 8-48 14-80 8C70 88 40 40 40 0Z" />
        </svg>
      </div>

      <div
        className="pointer-events-none absolute -top-8 left-[18%] hidden h-28 w-28 rounded-full bg-red-sinova/15 blur-3xl lg:block"
        aria-hidden="true"
      />

      <div className="relative mx-auto flex h-[82px] max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link
          to="/"
          className="relative z-20 flex min-w-0 shrink items-center gap-2 rounded-2xl bg-white/95 px-3 py-1.5 shadow-[0_4px_8px_rgba(0,0,0,0.12),0_16px_32px_rgba(0,0,0,0.18),0_32px_56px_rgba(0,0,0,0.14)] ring-1 ring-black/10 backdrop-blur-md transition hover:bg-white hover:shadow-[0_6px_12px_rgba(0,0,0,0.14),0_20px_40px_rgba(0,0,0,0.2)] sm:gap-2.5"
        >
          <img
            src={fabrica}
            alt="Fábrica de Software"
            className="h-9 w-auto shrink-0 sm:h-10"
          />
          <span className="hidden h-9 w-px shrink-0 bg-black/15 sm:block" aria-hidden="true" />
          <SindesenaLogo className="h-10 shrink-0 sm:h-11" />
          <span className="hidden h-9 w-px shrink-0 bg-black/15 xl:block" aria-hidden="true" />
          <SinovaWordmark size="sm" className="hidden shrink-0 xl:block" />
        </Link>

        <div className="relative z-20 ml-auto flex items-center gap-3">
          <nav
            className="hidden items-center rounded-full bg-white/95 p-1 shadow-[0_4px_8px_rgba(0,0,0,0.12),0_14px_28px_rgba(0,0,0,0.16),0_28px_48px_rgba(0,0,0,0.1)] ring-1 ring-black/10 backdrop-blur-md lg:flex"
            aria-label="Principal"
          >
            {NAV_LINKS.map((link) => {
              const to = resolveHref(link.href)
              const current =
                link.href === '/equipo'
                  ? onTeam
                  : !onTeam &&
                    (link.href === '#inicio'
                      ? location.hash === '' || location.hash === '#inicio'
                      : location.hash === link.href)

              return (
                <Link
                  key={link.href}
                  to={to}
                  aria-current={current ? 'page' : undefined}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold whitespace-nowrap transition-all',
                    current
                      ? 'bg-red-sinova text-white shadow-[0_4px_10px_rgba(120,0,8,0.35),0_14px_26px_rgba(225,6,19,0.4)]'
                      : 'text-neutral-800 hover:bg-neutral-50 hover:text-red-sinova',
                  )}
                >
                  {link.href === '#inicio' && <House size={14} weight="fill" />}
                  {link.label}
                </Link>
              )
            })}
          </nav>

          <Link
            to="/iniciar-sesion"
            className="hidden items-center gap-2 rounded-full bg-red-sinova px-4 py-2.5 text-sm font-semibold text-white shadow-[0_4px_10px_rgba(120,0,8,0.35),0_16px_32px_rgba(225,6,19,0.42)] transition hover:bg-red-dark hover:shadow-[0_6px_14px_rgba(120,0,8,0.4),0_20px_38px_rgba(225,6,19,0.48)] active:scale-[0.98] sm:inline-flex"
          >
            <User size={16} weight="fill" />
            Iniciar sesión
          </Link>

          <button
            type="button"
            className="rounded-full bg-white/95 p-2 text-neutral-800 shadow-[0_8px_20px_rgba(15,23,42,0.12)] ring-1 ring-black/5 lg:hidden"
            aria-expanded={open}
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setOpen((value) => !value)}
          >
            <List size={24} />
          </button>
        </div>
      </div>

      <nav
        className={cn(
          'relative z-20 border-t border-black/5 bg-white/95 shadow-lg backdrop-blur-md lg:hidden',
          open ? 'block' : 'hidden',
        )}
      >
        {NAV_LINKS.map((link) => (
          <Link
            key={link.href}
            to={resolveHref(link.href)}
            onClick={() => setOpen(false)}
            className="block px-5 py-3 text-sm font-semibold text-neutral-800"
          >
            {link.label}
          </Link>
        ))}
        <div className="px-5 pb-4">
          <Link
            to="/iniciar-sesion"
            onClick={() => setOpen(false)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-red-sinova px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_18px_rgba(225,6,19,0.3)]"
          >
            <User size={16} weight="fill" />
            Iniciar sesión
          </Link>
        </div>
      </nav>
    </header>
  )
}

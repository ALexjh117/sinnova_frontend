import { useState, type FormEvent } from 'react'
import {
  Broadcast,
  Eye,
  EyeSlash,
  Lock,
  ShieldCheck,
  SignIn,
  UserCheck,
  UsersThree,
} from '@phosphor-icons/react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useSession } from '@/lib/session'
import { SindesenaLogo, SinovaWordmark } from '@/components/brand/BrandMarks'
import fondo from '@/assets/auth/login-fondo.jpg'
import fabrica from '@/assets/brand/logo-fabrica-oscuro.png'

const highlights = [
  {
    icon: UserCheck,
    label: 'Asistencia Registrada',
    description: 'Control claro de presencia en asambleas y jornadas sindicales.',
    accent: 'from-red-sinova/30 to-red-sinova/5',
  },
  {
    icon: Broadcast,
    label: 'Información en tiempo real',
    description: 'Eventos, avisos y novedades al instante para toda la base.',
    accent: 'from-sky-400/25 to-sky-400/5',
  },
  {
    icon: ShieldCheck,
    label: 'Transparencia y confianza',
    description: 'Procesos trazables que refuerzan la credibilidad del sindicato.',
    accent: 'from-emerald-400/25 to-emerald-400/5',
  },
] as const

export default function Login() {
  const navigate = useNavigate()
  const { user, ready, login } = useSession()
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (ready && user) {
    return <Navigate to="/panel" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const usuario = String(form.get('usuario') ?? '').trim()
    const password = String(form.get('password') ?? '')
    setError(null)
    setPending(true)

    try {
      await login(usuario, password, remember)
      navigate('/panel', { replace: true })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo iniciar sesión')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="relative min-h-[100dvh] overflow-hidden bg-[#07101c] text-white">
      <img
        src={fondo}
        alt=""
        className="absolute inset-0 h-full w-full scale-105 object-cover object-[58%_42%]"
      />
      <div
        className="absolute inset-0 bg-[linear-gradient(105deg,rgba(4,10,22,0.82)_0%,rgba(4,10,22,0.72)_38%,rgba(4,10,22,0.45)_62%,rgba(4,10,22,0.58)_100%)]"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_78%_45%,rgba(225,6,19,0.18),transparent_42%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-white/75 via-white/35 to-transparent"
        aria-hidden="true"
      />

      <svg
        className="pointer-events-none absolute top-0 left-0 z-[5] h-40 w-72 sm:h-48 sm:w-80"
        viewBox="0 0 320 190"
        aria-hidden="true"
      >
        <path fill="#E10613" d="M0 0c92 10 178 48 214 122C118 58 48 92 0 128Z" />
        <path fill="#ffffff" opacity=".85" d="M0 0c52 18 92 52 108 108C58 52 22 34 0 30Z" />
      </svg>

      <svg
        className="pointer-events-none absolute right-0 bottom-0 z-[5] h-44 w-[300px] sm:h-56 sm:w-[380px]"
        viewBox="0 0 380 220"
        aria-hidden="true"
      >
        <path
          fill="#E10613"
          d="M20 220C160 108 250 52 380 18c0 54-62 122-164 156-94 32-176 34-196 46Z"
        />
        <path fill="#ffffff" d="M150 220c110-36 168-22 230-72 0 40-64 72-136 72H150Z" />
      </svg>

      <div className="relative z-10 mx-auto grid min-h-[100dvh] w-full max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:py-12 xl:px-8">
        <section className="relative max-w-xl pt-8 lg:pt-0">
          <Link
            to="/"
            className="login-rise group relative z-20 inline-flex min-w-0 items-center gap-4 transition"
          >
            <span
              className="pointer-events-none absolute -inset-x-6 -inset-y-4 -z-10 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.55)_0%,rgba(255,255,255,0.18)_45%,transparent_72%)] blur-md"
              aria-hidden="true"
            />
            <img
              src={fabrica}
              alt="Fábrica de Software"
              className="h-14 w-auto shrink-0 drop-shadow-[0_2px_10px_rgba(255,255,255,0.55)] sm:h-16"
            />
            <SindesenaLogo className="h-16 shrink-0 drop-shadow-[0_2px_12px_rgba(255,255,255,0.5)] sm:h-[4.5rem]" />
          </Link>

          <div className="login-rise relative mt-10 inline-block sm:mt-12" style={{ animationDelay: '0.06s' }}>
            <svg
              className="absolute -top-5 left-1 h-5 w-[220px] text-red-sinova sm:-top-6 sm:w-[280px]"
              viewBox="0 0 280 20"
              aria-hidden="true"
            >
              <path
                d="M8 14C70 2 150 2 272 12"
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </svg>
            <h1 className="text-[52px] leading-none font-black tracking-tight italic drop-shadow-[0_12px_30px_rgba(0,0,0,0.35)] sm:text-[68px] lg:text-[76px]">
              SIN<span className="text-red-sinova">OVA</span>
            </h1>
            <p className="mt-2 text-sm font-semibold tracking-wide text-white/80 sm:text-base">
              Sistema Integral de Gestión Sindical
            </p>
          </div>

          <h2
            className="login-rise mt-8 max-w-lg text-[28px] leading-[1.15] font-extrabold tracking-tight sm:text-[34px]"
            style={{ animationDelay: '0.1s' }}
          >
            Gestiona, participa y haz parte del{' '}
            <span className="text-red-sinova">cambio</span>
          </h2>

          <ul className="mt-10 grid gap-4 sm:grid-cols-3 sm:gap-4">
            {highlights.map(({ icon: Icon, label, description, accent }) => (
              <li
                key={label}
                className={`login-highlight group relative overflow-hidden rounded-3xl border border-white/15 bg-white/8 p-4 backdrop-blur-md transition duration-300 ease-out hover:-translate-y-1 hover:border-white/30 hover:bg-white/12 sm:p-5`}
              >
                <div
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${accent} opacity-80 transition duration-300 group-hover:opacity-100`}
                  aria-hidden="true"
                />
                <div className="relative">
                  <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-white/12 ring-1 ring-white/25 shadow-[0_8px_20px_rgba(0,0,0,0.2)] transition duration-300 group-hover:scale-105 group-hover:bg-red-sinova group-hover:ring-red-sinova/40">
                    <Icon
                      size={28}
                      weight="fill"
                      className="text-white transition duration-300"
                    />
                  </span>
                  <p className="text-[15px] leading-snug font-extrabold tracking-tight text-white sm:text-base">
                    {label}
                  </p>
                  <p className="mt-2 text-[12px] leading-relaxed font-medium text-white/70 sm:text-[13px]">
                    {description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex justify-center lg:justify-end">
          <div className="login-rise w-full max-w-[420px] rounded-[28px] border border-white/50 bg-white/92 p-6 shadow-[0_20px_50px_rgba(0,0,0,0.35),0_8px_20px_rgba(0,0,0,0.2)] backdrop-blur-xl sm:p-8" style={{ animationDelay: '0.18s' }}>
            <div className="mb-6 text-center">
              <div className="mx-auto mb-3 flex justify-center">
                <SinovaWordmark size="sm" />
              </div>
              <h2 className="text-xl font-extrabold tracking-tight text-neutral-950 sm:text-2xl">
                Bienvenido a <span className="text-red-sinova">SINOVA</span>
              </h2>
              <p className="mt-1.5 text-sm text-neutral-500">
                Inicia sesión para acceder al sistema
              </p>
            </div>

            <form className="space-y-4" onSubmit={handleSubmit}>
              <label className="block">
                <span className="sr-only">Usuario o correo</span>
                <span className="relative block">
                  <UsersThree
                    size={18}
                    weight="bold"
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-neutral-400"
                  />
                  <input
                    type="text"
                    name="usuario"
                    autoComplete="username"
                    required
                    placeholder="Usuario o Correo Electrónico"
                    className="w-full rounded-2xl border border-neutral-200 bg-neutral-50 py-3.5 pr-4 pl-11 text-sm font-medium text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-red-sinova/40 focus:bg-white focus:ring-4 focus:ring-red-sinova/10"
                  />
                </span>
              </label>

              <label className="block">
                <span className="sr-only">Contraseña</span>
                <span className="relative block">
                  <Lock
                    size={18}
                    weight="bold"
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-neutral-400"
                  />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete="current-password"
                    required
                    placeholder="Contraseña"
                    className="w-full rounded-2xl border border-neutral-200 bg-neutral-50 py-3.5 pr-12 pl-11 text-sm font-medium text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-red-sinova/40 focus:bg-white focus:ring-4 focus:ring-red-sinova/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {showPassword ? (
                      <EyeSlash size={18} weight="bold" />
                    ) : (
                      <Eye size={18} weight="bold" />
                    )}
                  </button>
                </span>
              </label>

              <div className="flex items-center justify-between gap-3 pt-0.5">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-neutral-700">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(event) => setRemember(event.target.checked)}
                    className="size-4 rounded border-neutral-300 text-red-sinova accent-red-sinova"
                  />
                  Recordarme
                </label>
                <a
                  href="#recuperar"
                  className="text-sm font-semibold text-sky-600 transition hover:text-sky-700"
                >
                  ¿Olvidaste tu contraseña?
                </a>
              </div>

              {error && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={pending}
                className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-red-sinova to-red-dark px-5 py-3.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(225,6,19,0.4)] transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
              >
                <SignIn size={18} weight="bold" />
                {pending ? 'Ingresando…' : 'Iniciar Sesión'}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-neutral-200" />
              <span className="text-xs font-semibold tracking-wide text-neutral-400 uppercase">
                o
              </span>
              <span className="h-px flex-1 bg-neutral-200" />
            </div>

            <Link
              to="/constancia"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-neutral-900 bg-white px-5 py-3 text-sm font-bold text-neutral-900 transition hover:bg-neutral-50 active:scale-[0.98]"
            >
              <ShieldCheck size={18} weight="fill" className="text-red-sinova" />
              Descargar mi constancia
            </Link>
            <Link to="/constancia/verificar" className="mt-3 block text-center text-sm font-semibold text-neutral-600">
              Ya tengo el código
            </Link>

            <p className="mt-6 text-center text-xs font-medium text-neutral-400">
              SINDESENA Cauca • SINOVA
            </p>

            <p className="mt-3 text-center text-xs text-neutral-500">
              <Link to="/" className="font-semibold text-neutral-700 underline-offset-2 hover:underline">
                Volver al inicio
              </Link>
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}

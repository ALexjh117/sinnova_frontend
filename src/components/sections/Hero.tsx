import { ArrowRight, CalendarBlank, Play } from '@phosphor-icons/react'
import { Link } from 'react-router-dom'
import heroVisual from '@/assets/landing/hero-visual.jpg'

export function Hero() {
  return (
    <section id="inicio" className="relative overflow-hidden pt-[82px]">
      <div
        className="pointer-events-none absolute top-24 left-[18%] hidden h-40 w-40 rounded-full bg-red-sinova/10 blur-3xl lg:block"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute right-[20%] bottom-24 hidden h-48 w-48 rounded-full bg-sky-300/15 blur-3xl lg:block"
        aria-hidden="true"
      />

      <div className="absolute inset-y-0 -right-6 left-[30%] hidden overflow-hidden lg:block xl:left-[28%]">
        <img
          src={heroVisual}
          alt=""
          className="h-full w-full scale-[1.02] object-cover object-[52%_center]"
        />
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-[58%] bg-[linear-gradient(90deg,#ffffff_0%,rgba(255,255,255,0.92)_18%,rgba(255,255,255,0.55)_42%,rgba(255,255,255,0.18)_68%,rgba(255,255,255,0)_100%)]"
          aria-hidden="true"
        />
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center px-4 py-10 sm:px-5 lg:min-h-[580px] lg:grid-cols-[minmax(0,440px)_1fr] lg:py-10 lg:pl-6 xl:pl-8">
        <div className="relative max-w-[420px] pb-4 lg:pb-12">
          <div className="relative inline-block">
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
            <h1 className="text-[52px] leading-none font-black tracking-tight text-neutral-950 italic sm:text-[68px] lg:text-[78px]">
              SIN<span className="text-red-sinova">OVA</span>
            </h1>
          </div>
          <h2 className="mt-3 text-[26px] leading-[1.15] font-extrabold tracking-tight text-neutral-950 sm:text-[32px]">
            Gestiona, participa y
            <br />
            haz parte del <span className="text-red-sinova">cambio</span>
          </h2>
          <p className="mt-4 max-w-[390px] text-sm leading-relaxed text-neutral-600">
            Sistema Integral de Gestión Sindical de SINDESENA Cauca, para el
            registro de asistencia, eventos y participación de nuestra comunidad
            sindical.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to="/iniciar-sesion"
              className="inline-flex items-center gap-2 rounded-full bg-red-sinova px-5 py-2.5 text-sm font-semibold text-white shadow-[0_4px_10px_rgba(80,0,6,0.4),0_18px_36px_rgba(225,6,19,0.45)] transition hover:bg-red-dark hover:shadow-[0_6px_14px_rgba(80,0,6,0.45),0_22px_44px_rgba(225,6,19,0.5)] active:scale-[0.98]"
            >
              <CalendarBlank size={16} weight="fill" />
              Comenzar ahora
              <ArrowRight size={16} weight="bold" />
            </Link>
            <a
              href="#certificados"
              className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-900 shadow-[0_4px_8px_rgba(0,0,0,0.12),0_16px_32px_rgba(0,0,0,0.18)] ring-1 ring-black/10 transition hover:border-neutral-300 hover:shadow-[0_6px_12px_rgba(0,0,0,0.14),0_20px_40px_rgba(0,0,0,0.2)] active:scale-[0.98]"
            >
              <span className="grid size-5 place-items-center rounded-full border border-neutral-800">
                <Play size={9} weight="fill" className="translate-x-px" />
              </span>
              Conocer más
            </a>
          </div>
        </div>

        <div className="relative lg:hidden">
          <img
            src={heroVisual}
            alt="Mano con carnet SINOVA y asistencia registrada en asamblea de SINDESENA Cauca"
            className="hero-rise h-auto w-full rounded-2xl object-cover shadow-[0_10px_20px_rgba(0,0,0,0.2),0_28px_56px_rgba(0,0,0,0.32)]"
          />
        </div>
      </div>

      <svg
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-14 w-full lg:h-20"
        viewBox="0 0 1440 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          fill="#E10613"
          d="M0 54C240 88 460 18 760 48C1060 78 1260 20 1440 42V68C1240 40 1050 96 760 72C470 48 230 108 0 78Z"
        />
        <path
          fill="#ffffff"
          d="M0 74C260 108 480 36 780 62C1080 88 1280 34 1440 56V100H0Z"
        />
      </svg>
    </section>
  )
}

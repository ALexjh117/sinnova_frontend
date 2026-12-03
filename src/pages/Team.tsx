import type { ReactNode } from 'react'
import {
  ArrowLeft,
  ChartLineUp,
  Code,
  GithubLogo,
  UserFocus,
} from '@phosphor-icons/react'
import { Link } from 'react-router-dom'
import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import fondo from '@/assets/landing/equipo-fondo.jpg'
import alex from '@/assets/team/alex-chaguendo.jpg'
import henry from '@/assets/team/henry-eduardo-bastidas.png'

const stacks = [
  { label: 'React', className: 'bg-[#61DAFB]/20 text-[#0B7EA4]', mark: '⚛' },
  { label: 'Node', className: 'bg-[#3C873A]/15 text-[#2F9E44]', mark: 'N' },
  { label: 'PostgreSQL', className: 'bg-[#336791]/15 text-[#336791]', mark: 'PG' },
  {
    label: 'GitHub',
    className: 'bg-neutral-900 text-white',
    icon: <GithubLogo size={16} weight="fill" />,
  },
]

export default function Team() {
  return (
    <div className="page flex min-h-screen flex-col overflow-x-hidden bg-[#050d1a] text-white">
      <div className="relative min-h-[100dvh]">
        <Navbar />

        <section className="relative overflow-hidden pt-[78px]">
          <img
            src={fondo}
            alt=""
            className="absolute inset-0 h-full w-full scale-110 object-cover object-[50%_40%]"
          />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_20%,rgba(225,6,19,0.28),transparent_42%),linear-gradient(180deg,rgba(5,13,26,0.55)_0%,rgba(5,13,26,0.35)_35%,rgba(5,13,26,0.78)_100%)]" />
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-white/80 via-white/40 to-transparent" />

          <div
            className="pointer-events-none absolute -top-10 -left-16 h-56 w-56 rounded-full bg-red-sinova/40 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute right-[12%] bottom-[18%] h-64 w-64 rounded-full bg-sky-400/20 blur-3xl"
            aria-hidden="true"
          />

          <svg
            className="pointer-events-none absolute top-0 left-0 z-[5] h-36 w-64"
            viewBox="0 0 260 150"
            aria-hidden="true"
          >
            <path fill="#E10613" d="M0 0c70 12 140 42 156 96C96 48 40 84 0 112Z" />
            <path fill="#ffffff" opacity=".28" d="M0 0c40 22 68 50 74 88C42 48 16 30 0 28Z" />
          </svg>
          <svg
            className="pointer-events-none absolute right-0 bottom-0 z-[5] h-48 w-[340px]"
            viewBox="0 0 340 190"
            aria-hidden="true"
          >
            <path
              fill="#E10613"
              d="M24 190C150 96 230 48 340 22c0 48-56 108-148 136-86 26-160 28-168 32Z"
            />
            <path fill="#0a0a0a" d="M140 190c100-32 150-18 200-60 0 34-56 60-120 60H140Z" />
          </svg>

          <div className="relative z-10 mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 lg:pb-24 lg:pt-14">
            <div className="mb-12 flex flex-col gap-6 lg:mb-14 lg:flex-row lg:items-end lg:justify-between">
              <Link
                to="/"
                className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white/90 backdrop-blur-md transition hover:bg-white/20"
              >
                <ArrowLeft size={16} weight="bold" />
                Volver al inicio
              </Link>

              <div className="max-w-xl lg:text-right">
                <p className="font-script text-4xl leading-none text-white sm:text-5xl">
                  Detrás de
                </p>
                <h1 className="relative mt-2 inline-block text-5xl font-black tracking-tight italic sm:text-6xl lg:text-7xl">
                  <svg
                    className="absolute -top-5 right-1 h-5 w-[190px] text-red-sinova sm:-top-6 sm:w-[240px]"
                    viewBox="0 0 240 18"
                    aria-hidden="true"
                  >
                    <path
                      d="M6 13C78 2 150 2 234 11"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                  </svg>
                  SIN<span className="text-red-sinova">OVA</span>
                </h1>
                <div className="mt-5 inline-flex items-center rounded-full border border-red-sinova/90 bg-black/40 px-5 py-2 text-sm font-semibold tracking-wide backdrop-blur-md">
                  Equipo de Desarrollo
                </div>
                <p className="mt-4 text-base text-white/85 sm:text-lg">
                  Construyendo <span className="font-semibold text-white">soluciones</span>,
                  impulsando el cambio
                </p>
              </div>
            </div>

            <div className="grid items-start gap-6 sm:grid-cols-2 sm:gap-8">
              <MemberCard
                photo={
                  <img
                    src={alex}
                    alt="Alex Chaguendo"
                    className="h-full w-full object-cover object-[center_28%]"
                  />
                }
                badge={<Code size={22} weight="bold" />}
                name="Alex Chaguendo"
                role="Desarrollador Tech Lead"
                body="Arquitectura, desarrollo y soluciones innovadoras"
                footer={
                  <div className="flex items-center gap-2.5">
                    {stacks.map((item) => (
                      <span
                        key={item.label}
                        title={item.label}
                        className={`grid size-9 place-items-center rounded-full text-xs font-black shadow-sm ${item.className}`}
                      >
                        {item.icon ?? item.mark}
                      </span>
                    ))}
                  </div>
                }
              />

              <MemberCard
                photo={
                  <img
                    src={henry}
                    alt="Henry Eduardo Bastidas"
                    className="h-full w-full object-cover object-[center_20%]"
                  />
                }
                badge={<UserFocus size={22} weight="bold" />}
                name="Henry Eduardo Bastidas"
                role="Product Owner"
                body="Visión, estrategia y foco en el usuario"
                footer={
                  <span className="grid size-9 place-items-center rounded-full bg-neutral-900 text-white shadow-sm">
                    <ChartLineUp size={16} weight="bold" />
                  </span>
                }
              />
            </div>
          </div>
        </section>
      </div>
      <Footer />
    </div>
  )
}

function MemberCard({
  photo,
  badge,
  name,
  role,
  body,
  footer,
}: {
  photo: ReactNode
  badge: ReactNode
  name: string
  role: string
  body: string
  footer: ReactNode
}) {
  return (
    <article className="overflow-hidden rounded-3xl bg-white text-neutral-950 shadow-[0_18px_40px_rgba(0,0,0,0.28)]">
      <div className="aspect-square overflow-hidden bg-neutral-200">{photo}</div>
      <div className="p-5">
        <div className="mb-4 grid size-11 place-items-center rounded-2xl bg-red-sinova text-white">
          {badge}
        </div>
        <h2 className="text-2xl leading-none font-extrabold tracking-tight">{name}</h2>
        <p className="mt-2 text-sm font-semibold text-neutral-700">{role}</p>
        <div className="mt-3 h-0.5 w-12 rounded-full bg-red-sinova" />
        <p className="mt-3 text-sm leading-relaxed text-neutral-600">{body}</p>
        <div className="mt-5">{footer}</div>
      </div>
    </article>
  )
}

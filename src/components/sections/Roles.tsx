import type { ElementType } from 'react'
import { ArrowRight, GearSix, User, Users } from '@phosphor-icons/react'
import { cn } from '@/lib/cn'

const roles: { title: string; body: string; icon: ElementType; tone: string }[] = [
  {
    title: 'Administrador',
    body: 'Gestiona usuarios, eventos y reportes por sede.',
    icon: GearSix,
    tone: 'bg-[#3A3A3A]',
  },
  {
    title: 'Organizador',
    body: 'Crea eventos y controla la asistencia de los participantes.',
    icon: Users,
    tone: 'bg-red-sinova',
  },
  {
    title: 'Participante',
    body: 'Descarga su constancia con el documento, sin crear una cuenta.',
    icon: User,
    tone: 'bg-neutral-950',
  },
]

export function Roles() {
  return (
    <section id="acerca" className="scroll-mt-24 py-14 lg:py-20">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 sm:px-6 lg:grid-cols-[minmax(0,300px)_1fr] lg:gap-10">
        <div>
          <p className="flex items-center gap-3 text-sm font-semibold text-red-sinova">
            <span className="h-[3px] w-7 rounded-full bg-red-sinova" aria-hidden="true" />
            Roles del sistema
          </p>
          <h2 className="mt-3 text-4xl leading-[1.08] font-extrabold tracking-tight text-neutral-950 lg:text-5xl">
            Accesos para todos los actores
          </h2>
          <p className="mt-4 max-w-sm text-base leading-relaxed text-neutral-600">
            Una plataforma diseñada para el SINDESENA, con roles definidos y control por regional y sede.
          </p>
          <a
            href="#certificados"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-red-sinova px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-dark active:scale-[0.98]"
          >
            Saber más
            <ArrowRight size={16} weight="bold" />
          </a>
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          {roles.map((role) => (
            <article
              key={role.title}
              className="flex min-h-[280px] flex-col items-center rounded-3xl border border-neutral-200 bg-white px-6 py-9 text-center shadow-[0_12px_32px_rgba(17,24,39,0.06)] transition hover:border-red-sinova/35 hover:shadow-[0_16px_36px_rgba(225,6,19,0.1)]"
            >
              <div
                className={cn(
                  'grid size-20 place-items-center rounded-2xl text-white shadow-[0_10px_20px_rgba(15,23,42,0.12)]',
                  role.tone,
                )}
              >
                <role.icon size={34} weight="bold" />
              </div>
              <h3 className="mt-6 text-2xl font-extrabold tracking-tight text-neutral-950">{role.title}</h3>
              <p className="mt-3 text-base leading-relaxed text-neutral-600">{role.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

import type { ElementType } from 'react'
import { CalendarBlank, Certificate, ChartBar, QrCode } from '@phosphor-icons/react'

const features: { title: string; body: string; icon: ElementType }[] = [
  {
    title: 'Crear eventos',
    body: 'Organiza eventos sindicales por sede o regional.',
    icon: CalendarBlank,
  },
  {
    title: 'Registro por cédula',
    body: 'Escanea el documento para registrar la asistencia.',
    icon: QrCode,
  },
  {
    title: 'Certificados automáticos',
    body: 'Genera certificados de participación al finalizar el evento.',
    icon: Certificate,
  },
  {
    title: 'Reportes en tiempo real',
    body: 'Consulta la asistencia y descarga reportes.',
    icon: ChartBar,
  },
]

export function Features() {
  return (
    <section id="eventos" className="scroll-mt-24 pt-12 pb-16 lg:pt-16 lg:pb-20">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <div className="text-center">
          <p className="text-sm font-semibold text-neutral-800">Características principales</p>
          <h2 className="mt-2 text-[30px] font-extrabold tracking-tight text-neutral-950 lg:text-[36px]">
            Todo lo que necesitas en <span className="text-red-sinova">un solo lugar</span>
          </h2>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((item) => (
            <article
              key={item.title}
              className="rounded-[18px] bg-white p-6 shadow-[0_8px_24px_rgba(17,24,39,0.08)] transition-shadow hover:shadow-[0_14px_32px_rgba(17,24,39,0.12)]"
            >
              <item.icon size={30} weight="bold" className="text-red-sinova" />
              <h3 className="mt-4 text-[15px] font-bold text-neutral-950">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-500">{item.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

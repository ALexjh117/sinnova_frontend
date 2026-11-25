import { Fragment, type ElementType } from 'react'
import { ArrowRight, CalendarBlank, Certificate, QrCode } from '@phosphor-icons/react'

const steps: { n: string; title: string; body: string; icon: ElementType }[] = [
  {
    n: '1',
    title: 'Crea un evento',
    body: 'Define el evento sindical, fecha y lugar.',
    icon: CalendarBlank,
  },
  {
    n: '2',
    title: 'Registra la asistencia',
    body: 'Escanea la cédula o código QR de los asistentes.',
    icon: QrCode,
  },
  {
    n: '3',
    title: 'Genera certificados',
    body: 'Descarga el certificado de participación.',
    icon: Certificate,
  },
]

export function Steps() {
  return (
    <section id="certificados" className="relative scroll-mt-24 overflow-hidden py-16 lg:py-20">
      <svg
        className="pointer-events-none absolute top-6 -left-16 h-64 w-72 text-neutral-100"
        viewBox="0 0 280 240"
        aria-hidden="true"
      >
        <path
          fill="currentColor"
          d="M20 200C20 80 80 10 180 30c70 14 90 80 60 130-28 46-120 70-220 40Z"
        />
      </svg>
      <svg
        className="pointer-events-none absolute right-0 -bottom-6 h-56 w-[420px]"
        viewBox="0 0 420 220"
        aria-hidden="true"
      >
        <path
          fill="#E10613"
          d="M40 180C140 80 240 40 420 20c0 40-20 90-80 120-90 46-210 70-300 40Z"
        />
        <path
          fill="#E10613"
          d="M180 200c80-30 150-20 240-50 0 28-30 48-90 58-70 12-130 8-150-8Z"
        />
      </svg>

      <div className="relative mx-auto max-w-6xl px-5 sm:px-6">
        <div className="text-center">
          <p className="text-lg text-neutral-600">¿Cómo funciona?</p>
          <h2 className="mt-1 text-4xl font-extrabold tracking-tight text-neutral-950 lg:text-5xl">
            En <span className="text-red-sinova">3</span> pasos
          </h2>
        </div>

        <div className="mt-12 flex flex-col items-center justify-center gap-8 lg:flex-row lg:gap-4">
          {steps.map((step, index) => (
            <Fragment key={step.n}>
              <article className="flex w-full max-w-[230px] flex-col items-center text-center">
                <div className="relative">
                  <div className="grid size-[76px] place-items-center rounded-full bg-red-sinova text-white">
                    <step.icon size={30} weight="bold" />
                  </div>
                  <span className="absolute -top-1 -right-1 grid size-6 place-items-center rounded-full bg-red-sinova text-xs font-bold text-white ring-2 ring-white">
                    {step.n}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-bold text-neutral-950">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-neutral-500">{step.body}</p>
              </article>
              {index < steps.length - 1 && (
                <ArrowRight
                  size={26}
                  weight="bold"
                  className="shrink-0 rotate-90 text-neutral-300 lg:rotate-0"
                  aria-hidden="true"
                />
              )}
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  )
}

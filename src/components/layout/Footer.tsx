import { FacebookLogo, InstagramLogo, XLogo, YoutubeLogo } from '@phosphor-icons/react'
import { SindesenaLogo } from '@/components/brand/BrandMarks'
import fabrica from '@/assets/brand/logo-fabrica-oscuro.png'
import { SOCIALS } from '@/lib/constants'

const iconos = {
  YouTube: YoutubeLogo,
  X: XLogo,
  Instagram: InstagramLogo,
  Facebook: FacebookLogo,
} as const

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-8 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-4">
            <SindesenaLogo className="h-11" />
            <span className="hidden h-9 w-px bg-neutral-200 sm:block" aria-hidden="true" />
            <img src={fabrica} alt="Fábrica de Software" className="h-10 w-auto" />
          </div>
          <p className="mt-4 text-sm leading-relaxed font-medium text-neutral-700">
            Servicio Nacional de Aprendizaje SENA | Centro de Teleinformática y Producción Industrial CTPI - Regional Cauca
          </p>
          <a
            href="mailto:fabricasoftwarectpi@misena.edu.co"
            className="mt-2 inline-block text-sm font-semibold text-red-sinova hover:text-red-dark"
          >
            fabricasoftwarectpi@misena.edu.co
          </a>
          <p className="mt-3 text-xs font-medium text-neutral-500">Copyright©2026</p>
        </div>

        <div className="flex items-center gap-3">
          {SOCIALS.map((item) => {
            const Icon = iconos[item.label]
            return (
              <a
                key={item.label}
                href={item.href}
                aria-label={item.label}
                target="_blank"
                rel="noreferrer"
                className="grid size-11 place-items-center rounded-full border border-neutral-200 bg-white text-neutral-700 shadow-[0_6px_16px_rgba(15,23,42,0.05)] transition hover:border-red-sinova hover:text-red-sinova"
              >
                <Icon size={20} weight="fill" />
              </a>
            )
          })}
        </div>
      </div>
    </footer>
  )
}

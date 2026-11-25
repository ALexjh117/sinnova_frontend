import { SinovaWordmark } from '@/components/brand/BrandMarks'
import crowd from '@/assets/landing/banner-multitud.jpg'

export function Manifesto() {
  return (
    <section className="px-5 pt-2 pb-8 sm:px-6">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[22px]">
        <img
          src={crowd}
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[72%_center]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-black/15" />
        <div className="relative flex min-h-[168px] flex-col justify-center gap-4 px-7 py-8 sm:px-10 lg:flex-row lg:items-center lg:gap-10">
          <SinovaWordmark inverted />
          <div>
            <p className="font-script text-[40px] leading-none text-white sm:text-[48px]">
              Unidad, Trabajo y Dignidad
            </p>
            <svg className="mt-1 h-3 w-[280px] max-w-full text-white" viewBox="0 0 320 14" aria-hidden="true">
              <path
                d="M2 9C70 2 150 13 318 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>
      </div>
    </section>
  )
}

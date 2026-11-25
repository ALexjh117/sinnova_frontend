import { SinovaWordmark } from '@/components/brand/BrandMarks'
import asamblea from '@/assets/panel/banner-asamblea.jpg'

export function ModuleBanner({ title, text }: { title: string; text: string }) {
  return (
    <section className="relative isolate h-[190px] overflow-hidden rounded-[22px] bg-[#E10613] shadow-[0_16px_36px_rgba(185,12,16,0.2)]">
      <img
        src={asamblea}
        alt=""
        className="absolute inset-y-0 right-0 h-full w-[58%] object-cover object-[82%_center]"
      />
      <div className="absolute inset-y-0 left-0 w-[46%] bg-[#E10613]" />
      <div
        className="absolute inset-y-0 left-0 w-[250px] bg-white"
        style={{ clipPath: 'ellipse(78% 140% at 0% 50%)' }}
      />
      <svg className="pointer-events-none absolute top-0 right-0 h-14 w-32" viewBox="0 0 140 60" aria-hidden="true">
        <path fill="#E10613" d="M140 0H20c40 6 78 22 120 60V0Z" />
      </svg>
      <div className="relative flex h-full items-center">
        <SinovaWordmark size="sm" className="w-[230px] shrink-0 pl-6" />
        <div className="max-w-[280px] pr-4 text-white">
          <h2 className="text-[28px] leading-none font-extrabold tracking-tight">{title}</h2>
          <p className="mt-2 text-sm leading-snug font-medium text-white/95">{text}</p>
        </div>
      </div>
    </section>
  )
}

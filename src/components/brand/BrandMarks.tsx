import logoSindesena from '@/assets/brand/sindesena-cauca.png'
import { cn } from '@/lib/cn'

type MarkProps = {
  size?: number
}

export function FistMark({ size = 36 }: MarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className="block shrink-0"
    >
      <circle cx="24" cy="24" r="23" fill="#E10613" />
      <path
        fill="#fff"
        d="M17.2 28.6c0-2.2.4-6.8.4-9.2 0-1.1.7-1.8 1.7-1.8s1.7.7 1.7 1.8v4.2h.6V16.8c0-1.2.7-1.9 1.8-1.9 1.1 0 1.8.7 1.8 1.9v6.6h.6v-8c0-1.2.7-1.9 1.8-1.9 1.1 0 1.8.7 1.8 1.9v8h.6V18c0-1.1.7-1.8 1.7-1.8s1.7.7 1.7 1.8c0 3.8.2 7.4.2 9.2 0 4.6-3.2 8.2-8.8 8.2-5.7 0-8.6-3.4-8.6-8.8Z"
      />
    </svg>
  )
}

type LockupProps = {
  compact?: boolean
  className?: string
}

export function SindesenaLockup({ compact = false, className }: LockupProps) {
  return (
    <div className={cn('flex items-center', compact ? 'gap-1.5' : 'gap-2', className)}>
      <FistMark size={compact ? 36 : 44} />
      <div className="text-left leading-none">
        <strong
          className={cn(
            'block font-extrabold tracking-tight text-black',
            compact ? 'text-[13px]' : 'text-[15px]',
          )}
        >
          SINDESENA
        </strong>
        <span
          className={cn(
            'mt-0.5 block font-extrabold text-red-sinova',
            compact ? 'text-[10px]' : 'text-[12px]',
          )}
        >
          CAUCA
        </span>
      </div>
    </div>
  )
}

export function SindesenaLogo({ className }: { className?: string }) {
  return (
    <img
      src={logoSindesena}
      alt="SINDESENA Cauca"
      className={cn('w-auto object-contain', className)}
    />
  )
}

type WordmarkProps = {
  inverted?: boolean
  size?: 'sm' | 'md'
  className?: string
}

export function SinovaWordmark({
  inverted = false,
  size = 'md',
  className,
}: WordmarkProps) {
  return (
    <div className={cn('leading-none', inverted ? 'text-white' : 'text-black', className)}>
      <p
        className={cn(
          'font-black italic tracking-tight',
          size === 'sm' ? 'text-[26px]' : 'text-[40px]',
        )}
      >
        SIN
        <span className="text-red-sinova">OVA</span>
      </p>
      <small
        className={cn(
          'mt-1 block font-semibold leading-none',
          size === 'sm' ? 'text-[8px]' : 'text-[11px]',
          inverted ? 'text-white/85' : 'text-neutral-700',
        )}
      >
        Sistema Integral de Gestión Sindical
      </small>
    </div>
  )
}

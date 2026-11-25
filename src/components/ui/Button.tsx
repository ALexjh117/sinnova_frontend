import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

type ButtonProps = {
  children: ReactNode
  href?: string
  variant?: 'red' | 'ghost' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  onClick?: () => void
  disabled?: boolean
  className?: string
}

export function Button({
  children,
  href,
  variant = 'red',
  size = 'md',
  onClick,
  disabled,
  className,
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none'

  const variants = {
    red:
      'bg-red-sinova text-white hover:bg-red-dark focus-visible:ring-2 focus-visible:ring-red-sinova focus-visible:ring-offset-2',
    ghost:
      'bg-white text-gray-900 border border-gray-200 hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-gray-300 focus-visible:ring-offset-2',
    outline:
      'border border-gray-200 text-gray-900 hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-gray-300 focus-visible:ring-offset-2',
  }

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-5 py-2.5 text-base',
    lg: 'px-8 py-3 text-lg',
  }

  const Comp = href ? 'a' : 'button'

  return (
    <Comp
      href={href}
      type={href ? undefined : 'button'}
      onClick={onClick}
      disabled={disabled}
      className={cn(base, variants[variant], sizes[size], className)}
      aria-disabled={disabled || undefined}
    >
      {children}
    </Comp>
  )
}

import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

type CardProps = {
  children: ReactNode
  className?: string
  padded?: boolean
}

export function Card({ children, className, padded = true }: CardProps) {
  return (
    <article
      className={cn(
        'bg-white rounded-2xl shadow-sm border border-gray-100',
        padded ? 'p-6' : 'p-0',
        className,
      )}
    >
      {children}
    </article>
  )
}

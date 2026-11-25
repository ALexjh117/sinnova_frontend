import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

type ContainerProps = {
  children: ReactNode
  className?: string
  fullWidth?: boolean
}

export function Container({
  children,
  className,
  fullWidth = false,
}: ContainerProps) {
  return (
    <div
      className={cn(
        'w-full mx-auto',
        fullWidth ? 'max-w-7xl' : 'max-w-6xl px-4 sm:px-6 lg:px-8',
        className,
      )}
    >
      {children}
    </div>
  )
}

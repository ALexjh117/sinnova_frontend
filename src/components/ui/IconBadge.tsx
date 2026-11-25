import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

type IconBadgeProps = {
  icon: ReactNode
  className?: string
}

export function IconBadge({ icon, className }: IconBadgeProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-center w-12 h-12 rounded-xl bg-red-sinova/10 text-red-sinova',
        className,
      )}
    >
      {icon}
    </div>
  )
}

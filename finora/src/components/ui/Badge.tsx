import { cn } from '@/lib/utils'

interface BadgeProps {
  label:    string
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'peach'
  size?:    'sm' | 'md'
}

export default function Badge({
  label,
  variant = 'default',
  size    = 'sm',
}: BadgeProps) {
  return (
    <span className={cn(
      'inline-flex items-center font-semibold rounded-full',
      {
        'text-xs px-2 py-0.5': size === 'sm',
        'text-sm px-3 py-1':   size === 'md',
        'bg-dark-100  text-dark-600':    variant === 'default',
        'bg-success-50 text-success-700': variant === 'success',
        'bg-warning-50 text-warning-600': variant === 'warning',
        'bg-danger-50  text-danger-600':  variant === 'danger',
        'bg-peach-50   text-peach-700':   variant === 'peach',
      }
    )}>
      {label}
    </span>
  )
}

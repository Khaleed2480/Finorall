import { cn } from '@/lib/utils'

interface SpinnerProps {
  size?:  'sm' | 'md' | 'lg'
  color?: string
  className?: string
}

export default function Spinner({ size = 'md', className }: SpinnerProps) {
  return (
    <div className={cn(
      'border-2 border-peach-500 border-t-transparent rounded-full animate-spin',
      {
        'w-4 h-4': size === 'sm',
        'w-8 h-8': size === 'md',
        'w-12 h-12 border-4': size === 'lg',
      },
      className
    )} />
  )
}

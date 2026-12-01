import { forwardRef } from 'react'
import { cn } from '@/lib/utils'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  fullWidth?: boolean
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  className,
  children,
  disabled,
  ...props
}, ref) => {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-semibold rounded-xl transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-peach-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed',
        {
          // Variants
          'bg-gradient-brand text-white shadow-glow hover:opacity-90 active:scale-[0.98]':
            variant === 'primary',
          'bg-white text-dark-700 border border-dark-100 hover:bg-cream-100 active:scale-[0.98]':
            variant === 'secondary',
          'text-dark-600 hover:bg-dark-50 active:scale-[0.98]':
            variant === 'ghost',
          'bg-danger-500 text-white hover:bg-danger-600 active:scale-[0.98]':
            variant === 'danger',
          // Sizes
          'text-xs px-3 py-1.5 gap-1.5': size === 'sm',
          'text-sm px-4 py-2.5 gap-2':   size === 'md',
          'text-base px-6 py-3 gap-2':   size === 'lg',
          // Full width
          'w-full': fullWidth,
        },
        className
      )}
      {...props}
    >
      {loading ? (
        <>
          <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
          <span>Please wait...</span>
        </>
      ) : children}
    </button>
  )
})

Button.displayName = 'Button'
export default Button

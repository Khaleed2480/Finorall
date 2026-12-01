import { forwardRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '@/lib/utils'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
  leftIcon?: React.ReactNode
}

const Input = forwardRef<HTMLInputElement, InputProps>(({
  label,
  error,
  hint,
  leftIcon,
  type,
  className,
  ...props
}, ref) => {
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'
  const inputType = isPassword ? (showPassword ? 'text' : 'password') : type

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-sm font-medium text-dark-700">
          {label}
        </label>
      )}

      <div className="relative">
        {leftIcon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400">
            {leftIcon}
          </div>
        )}

        <input
          ref={ref}
          type={inputType}
          className={cn(
            'w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-dark-800 placeholder:text-dark-300 transition-all duration-200',
            'focus:outline-none focus:ring-2 focus:ring-peach-500 focus:border-transparent',
            'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-dark-50',
            error
              ? 'border-danger-500 focus:ring-danger-500'
              : 'border-dark-100 hover:border-dark-200',
            leftIcon  && 'pl-10',
            isPassword && 'pr-10',
            className
          )}
          {...props}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(p => !p)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-400 hover:text-dark-600 transition-colors"
          >
            {showPassword
              ? <EyeOff className="w-4 h-4" />
              : <Eye className="w-4 h-4" />
            }
          </button>
        )}
      </div>

      {error && (
        <p className="text-xs text-danger-500 font-medium">{error}</p>
      )}
      {hint && !error && (
        <p className="text-xs text-dark-400">{hint}</p>
      )}
    </div>
  )
})

Input.displayName = 'Input'
export default Input

import { AlertCircle, CheckCircle, Info, XCircle, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AlertProps {
  type?: 'success' | 'error' | 'warning' | 'info'
  message: string
  onClose?: () => void
  className?: string
}

const icons = {
  success: CheckCircle,
  error:   XCircle,
  warning: AlertCircle,
  info:    Info,
}

const styles = {
  success: 'bg-success-50 border-success-500 text-success-700',
  error:   'bg-danger-50  border-danger-500  text-danger-700',
  warning: 'bg-warning-50 border-warning-500 text-warning-600',
  info:    'bg-cream-100  border-peach-300   text-dark-700',
}

export default function Alert({
  type = 'info',
  message,
  onClose,
  className,
}: AlertProps) {
  const Icon = icons[type]

  return (
    <div className={cn(
      'flex items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium animate-slide-down',
      styles[type],
      className
    )}>
      <Icon className="w-4 h-4 mt-0.5 shrink-0" />
      <p className="flex-1">{message}</p>
      {onClose && (
        <button
          onClick={onClose}
          className="shrink-0 opacity-60 hover:opacity-100 transition-opacity"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  )
}

import { cn } from '@/lib/utils'
import Button from './Button'

interface EmptyStateProps {
  icon:        React.ReactNode
  title:       string
  description: string
  action?:     { label: string; onClick: () => void }
  className?:  string
}

export default function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={cn('text-center py-16', className)}>
      <div className="w-16 h-16 rounded-2xl bg-cream-200 flex items-center justify-center mx-auto mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-bold text-dark-700 mb-1">{title}</h3>
      <p className="text-dark-400 text-sm mb-4 max-w-sm mx-auto">{description}</p>
      {action && (
        <Button onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  )
}

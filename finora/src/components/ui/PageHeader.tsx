interface PageHeaderProps {
  title:       string
  subtitle?:   string
  action?:     React.ReactNode
}

export default function PageHeader({ title, subtitle, action }: PageHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h2 className="text-2xl font-bold text-dark-800">{title}</h2>
        {subtitle && (
          <p className="text-dark-400 text-sm mt-0.5">{subtitle}</p>
        )}
      </div>
      {action && <div>{action}</div>}
    </div>
  )
}

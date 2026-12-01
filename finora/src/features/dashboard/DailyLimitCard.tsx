import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Zap, ArrowRight } from 'lucide-react'
import { formatCurrency, cn } from '@/lib/utils'
import { getDailyLimitStatus, type DailyLimitStatus } from '@/lib/dailyLimit'

export default function DailyLimitCard() {
  const [status,  setStatus]  = useState<DailyLimitStatus | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    getDailyLimitStatus()
      .then(s => { if (!cancelled) setStatus(s) })
      .catch(() => { if (!cancelled) setStatus(null) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  if (loading) {
    return <div className="h-24 bg-white rounded-2xl shadow-card animate-pulse" />
  }

  // Couldn't load (for example the database update isn't applied yet): stay out of the way
  if (!status) return null

  // No limit set yet: gentle prompt
  if (!status.hasLimit) {
    return (
      <Link
        to="/settings/daily-limit"
        className="flex items-center gap-4 bg-white rounded-2xl p-5 shadow-card hover:shadow-card-md transition-shadow"
      >
        <div className="w-10 h-10 rounded-xl bg-peach-50 flex items-center justify-center shrink-0">
          <Zap className="w-5 h-5 text-peach-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-dark-800">Set a daily spending limit</p>
          <p className="text-xs text-dark-400">Get alerted before you overspend in a day</p>
        </div>
        <ArrowRight className="w-4 h-4 text-peach-500 shrink-0" />
      </Link>
    )
  }

  const exceeded = status.isActive && status.spent > status.limitAmount
  const warning  = status.isActive && !exceeded &&
    status.spent >= status.limitAmount * (status.alertAtPercent / 100)
  const off      = !status.isActive
  const barPct   = Math.min(Math.max(status.usedPercent, 0), 100)

  return (
    <Link
      to="/settings/daily-limit"
      className={cn(
        'block rounded-2xl p-5 border transition-shadow hover:shadow-card-md',
        off      ? 'bg-white border-dark-100' :
        exceeded ? 'bg-danger-50 border-danger-200' :
        warning  ? 'bg-warning-50 border-warning-200' :
                   'bg-white border-dark-50 shadow-card'
      )}
    >
      <div className="flex items-center gap-3 mb-3">
        <div className={cn(
          'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
          off      ? 'bg-dark-50' :
          exceeded ? 'bg-danger-100' :
          warning  ? 'bg-warning-100' : 'bg-success-50'
        )}>
          <Zap className={cn(
            'w-4 h-4',
            off      ? 'text-dark-400' :
            exceeded ? 'text-danger-600' :
            warning  ? 'text-warning-600' : 'text-success-600'
          )} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-dark-800">
            {off      ? 'Daily limit is turned off' :
             exceeded ? 'Daily limit exceeded' :
             warning  ? 'Approaching daily limit' : 'Daily spending'}
          </p>
          <p className="text-xs text-dark-400">
            {formatCurrency(status.spent, status.currency)} of{' '}
            {formatCurrency(status.limitAmount, status.currency)} today
          </p>
        </div>
        <ArrowRight className="w-4 h-4 text-dark-300 shrink-0" />
      </div>

      <div className="w-full h-2 bg-dark-50 rounded-full overflow-hidden">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-500',
            off      ? 'bg-dark-300' :
            exceeded ? 'bg-danger-500' :
            warning  ? 'bg-warning-500' : 'bg-success-500'
          )}
          style={{ width: `${barPct}%` }}
        />
      </div>

      <p className="text-xs text-dark-500 mt-2">
        {exceeded
          ? `${formatCurrency(Math.abs(status.remaining), status.currency)} over your limit`
          : `${formatCurrency(Math.max(status.remaining, 0), status.currency)} remaining`}
      </p>
    </Link>
  )
}
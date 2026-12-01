import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Zap, Bell, Save } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAuth } from '@/hooks/useAuth'
import { formatCurrency, cn } from '@/lib/utils'
import { SUPPORTED_CURRENCIES } from '@/lib/constants'
import {
  getDailyLimitStatus, saveDailyLimit, type DailyLimitStatus,
} from '@/lib/dailyLimit'
import Button from '@/components/ui/Button'
import Input  from '@/components/ui/Input'
import Alert  from '@/components/ui/Alert'

// ── Schema ────────────────────────────────────────────────────────────────────

const schema = z.object({
  limit_amount:     z.string().min(1, 'Enter a limit').refine(
    v => /^\d+(\.\d{1,2})?$/.test(v.trim()) && parseFloat(v) > 0,
    'Enter an amount greater than zero, with up to 2 decimal places'
  ),
  currency:         z.string().min(1, 'Select a currency'),
  alert_at_percent: z.number().min(1).max(100),
  is_active:        z.boolean(),
})

type FormData = z.infer<typeof schema>

// ── Main page ─────────────────────────────────────────────────────────────────

export default function DailyLimitPage() {
  const { profile } = useAuth()
  const defaultCurrency = profile?.default_currency ?? 'NGN'

  const [status,  setStatus]  = useState<DailyLimitStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving,  setSaving]  = useState(false)
  const [success, setSuccess] = useState('')
  const [error,   setError]   = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      limit_amount:     '',
      currency:         defaultCurrency,
      alert_at_percent: 80,
      is_active:        true,
    },
  })

  const watchedLimit    = watch('limit_amount')
  const watchedPercent  = watch('alert_at_percent')
  const watchedCurrency = watch('currency')

  // Today's numbers always come from the database (correct timezone, correct
  // currency conversion, transfers and income excluded).
  const loadStatus = useCallback(async (resetForm: boolean) => {
    try {
      const s = await getDailyLimitStatus()
      setStatus(s)
      if (resetForm && s.hasLimit) {
        reset({
          limit_amount:     String(s.limitAmount),
          currency:         s.currency,
          alert_at_percent: s.alertAtPercent,
          is_active:        s.isActive,
        })
      }
      setError('')
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Could not load your daily limit. Please refresh the page.'
      )
    }
  }, [reset])

  useEffect(() => {
    loadStatus(true).finally(() => setLoading(false))
  }, [loadStatus])

  async function onSubmit(data: FormData) {
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await saveDailyLimit({
        limitAmount:    data.limit_amount.trim(),
        currency:       data.currency,
        alertAtPercent: data.alert_at_percent,
        isActive:       data.is_active,
      })
      setSuccess('Daily limit saved successfully')
      await loadStatus(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save your limit. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  // Live preview of the alert amount while editing
  const formLimit = parseFloat(watchedLimit || '0')
  const alertAt   = formLimit * ((watchedPercent || 80) / 100)

  // Status of the SAVED limit
  const hasLimit   = !!status?.hasLimit
  const isOff      = hasLimit && !status!.isActive
  const isOver     = hasLimit && status!.isActive && status!.spent > status!.limitAmount
  const isNear     = hasLimit && status!.isActive && !isOver &&
                     status!.spent >= status!.limitAmount * (status!.alertAtPercent / 100)
  const barPct     = status ? Math.min(Math.max(status.usedPercent, 0), 100) : 0

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-peach-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">

      <div>
        <h2 className="text-2xl font-bold text-dark-800">Daily Spending Limit</h2>
        <p className="text-dark-400 text-sm mt-0.5">
          Set a daily cap and get alerted before you overspend
        </p>
      </div>

      {error   && <Alert type="error"   message={error}   onClose={() => setError('')}   />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess('')} />}

      {/* Today's spending status */}
      {hasLimit && status && (
        <div className={cn(
          'rounded-2xl p-5 border',
          isOff  ? 'bg-dark-50     border-dark-100'    :
          isOver ? 'bg-danger-50   border-danger-200'  :
          isNear ? 'bg-warning-50  border-warning-200' :
                   'bg-success-50  border-success-200'
        )}>
          <div className="flex items-center gap-3 mb-3">
            <div className={cn(
              'w-9 h-9 rounded-xl flex items-center justify-center',
              isOff  ? 'bg-dark-100'    :
              isOver ? 'bg-danger-100'  :
              isNear ? 'bg-warning-100' : 'bg-success-100'
            )}>
              <Zap className={cn(
                'w-4 h-4',
                isOff  ? 'text-dark-500'    :
                isOver ? 'text-danger-600'  :
                isNear ? 'text-warning-600' : 'text-success-600'
              )} />
            </div>
            <div>
              <p className={cn(
                'text-sm font-bold',
                isOff  ? 'text-dark-700'    :
                isOver ? 'text-danger-700'  :
                isNear ? 'text-warning-700' : 'text-success-700'
              )}>
                {isOff  ? 'Daily limit is turned off' :
                 isOver ? 'Daily limit exceeded'      :
                 isNear ? 'Approaching daily limit'   :
                          'Within daily limit'}
              </p>
              <p className={cn(
                'text-xs',
                isOff  ? 'text-dark-500'    :
                isOver ? 'text-danger-600'  :
                isNear ? 'text-warning-600' : 'text-success-600'
              )}>
                {formatCurrency(status.spent, status.currency)} spent today
                {' '}of {formatCurrency(status.limitAmount, status.currency)}
              </p>
            </div>
          </div>

          {/* Progress bar */}
          <div className="w-full h-2 bg-white/60 rounded-full overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500',
                isOff  ? 'bg-dark-300'    :
                isOver ? 'bg-danger-500'  :
                isNear ? 'bg-warning-500' : 'bg-success-500'
              )}
              style={{ width: `${barPct}%` }}
            />
          </div>

          <p className={cn(
            'text-xs mt-2',
            isOff  ? 'text-dark-500'    :
            isOver ? 'text-danger-600'  :
            isNear ? 'text-warning-600' : 'text-success-600'
          )}>
            {isOver
              ? `${formatCurrency(Math.abs(status.remaining), status.currency)} over limit`
              : `${formatCurrency(Math.max(status.remaining, 0), status.currency)} remaining`
            }
          </p>

          <p className="text-xs text-dark-400 mt-3">
            Today is {status.localDate} ({status.timeZone}). Income and transfers
            between your accounts are not counted.
          </p>

          {status.unconvertedCount > 0 && (
            <p className="text-xs text-warning-700 mt-2">
              {status.unconvertedCount} expense{status.unconvertedCount !== 1 ? 's were' : ' was'} in
              another currency with no exchange rate on file, so
              {status.unconvertedCount !== 1 ? ' they are' : ' it is'} not
              included in this total.
            </p>
          )}
        </div>
      )}

      {/* No limit yet */}
      {!hasLimit && (
        <div className="bg-peach-50 border border-peach-100 rounded-2xl px-5 py-4">
          <p className="text-sm text-peach-700 font-medium">
            You haven't set a daily limit yet. Set one below and we'll alert you
            when you get close, and again if you go over.
          </p>
        </div>
      )}

      {/* Form */}
      <div className="bg-white rounded-2xl shadow-card p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-lg bg-peach-50 flex items-center justify-center">
            <Bell className="w-4 h-4 text-peach-600" />
          </div>
          <h3 className="text-base font-bold text-dark-800">Limit settings</h3>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Daily limit"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder="0.00"
              error={errors.limit_amount?.message}
              {...register('limit_amount')}
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-dark-700">Currency</label>
              <select
                {...register('currency')}
                className="w-full rounded-xl border border-dark-100 bg-white px-4 py-2.5 text-sm text-dark-800 focus:outline-none focus:ring-2 focus:ring-peach-500"
              >
                {SUPPORTED_CURRENCIES.map(c => (
                  <option key={c.code} value={c.code}>{c.code}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Alert threshold slider */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-dark-700">
                Warn me at
              </label>
              <span className="text-sm font-bold text-peach-600">
                {watchedPercent}%
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              {...register('alert_at_percent', { valueAsNumber: true })}
              className="w-full accent-peach-500"
            />
            <div className="flex justify-between text-xs text-dark-400">
              <span>10%</span>
              <span>
                {formLimit > 0
                  ? `Warning at ${formatCurrency(alertAt, watchedCurrency)}`
                  : 'Set a limit first'
                }
              </span>
              <span>100%</span>
            </div>
          </div>

          {/* Active toggle */}
          <div className="flex items-center justify-between py-3 border-t border-dark-50">
            <div>
              <p className="text-sm font-semibold text-dark-700">Enable limit</p>
              <p className="text-xs text-dark-400">
                Turn off to pause alerts temporarily
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                {...register('is_active')}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-dark-200 peer-checked:bg-peach-500 rounded-full transition-colors duration-200 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
            </label>
          </div>

          <div className="bg-cream-50 border border-cream-200 rounded-xl px-4 py-3">
            <p className="text-xs text-dark-500">
              You'll get one warning when you reach {watchedPercent || 80}% of your limit and
              one alert if you exceed it, each at most once per day. They appear in{' '}
              <Link to="/notifications" className="font-semibold text-peach-600 hover:text-peach-700">
                Notifications
              </Link>
              , even if you're not using the app.
            </p>
          </div>

          <Button type="submit" loading={saving}>
            <Save className="w-4 h-4" />
            Save limit
          </Button>
        </form>
      </div>
    </div>
  )
}
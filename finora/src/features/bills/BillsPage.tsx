import { useEffect, useState } from 'react'
import { Plus, Receipt, Trash2, Bell, CheckCircle, Clock, ChevronDown } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { formatCurrency, formatDate, cn } from '@/lib/utils'
import { EXPENSE_CATEGORIES, SUPPORTED_CURRENCIES } from '@/lib/constants'
import { todayISO } from '@/lib/dates'
import type { RecurringBill, Account } from '@/types'
import Button from '@/components/ui/Button'
import Input  from '@/components/ui/Input'
import Modal  from '@/components/ui/Modal'
import Alert  from '@/components/ui/Alert'
import Badge  from '@/components/ui/Badge'

// ── Bill-related database calls (kept in this file so the page is self-contained) ──
// ── Typed wrappers around the bill-related database functions ────────────────

type RpcResult = { data: unknown; error: { message: string } | null }
type RpcClient = {
  rpc: (fn: string, args?: Record<string, unknown>) => PromiseLike<RpcResult>
}

async function callRpc(fn: string, args?: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await (supabase as unknown as RpcClient).rpc(fn, args)
  if (error) throw new Error(error.message)
  return data
}

// ── Mark a bill as paid ──────────────────────────────────────────────────────
// The database moves the due date forward by one period (daily / weekly /
// monthly / yearly) with correct month-end handling, and returns the new date.

async function markBillPaid(billId: string): Promise<string> {
  const data = await callRpc('mark_bill_paid', { p_bill_id: billId })
  return String(data)
}

// ── Reminder preferences ─────────────────────────────────────────────────────

interface NotificationPreferences {
  billRemindersEnabled:     boolean
  billRemindDaysBefore:     number
  billOverdueAlertsEnabled: boolean
  timeZone:                 string
}

interface PrefsRow {
  bill_reminders_enabled:      boolean
  bill_remind_days_before:     number
  bill_overdue_alerts_enabled: boolean
  time_zone:                   string
}

async function getNotificationPreferences(): Promise<NotificationPreferences> {
  const data = await callRpc('get_notification_preferences')
  const row = ((data ?? []) as PrefsRow[])[0]
  if (!row) throw new Error('Could not load reminder settings')
  return {
    billRemindersEnabled:     row.bill_reminders_enabled,
    billRemindDaysBefore:     Number(row.bill_remind_days_before),
    billOverdueAlertsEnabled: row.bill_overdue_alerts_enabled,
    timeZone:                 row.time_zone,
  }
}

interface SaveNotificationPreferencesInput {
  billRemindersEnabled:     boolean
  billRemindDaysBefore:     number
  billOverdueAlertsEnabled: boolean
}

function getBrowserTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null
  } catch {
    return null
  }
}

async function saveNotificationPreferences(
  input: SaveNotificationPreferencesInput
): Promise<void> {
  await callRpc('set_notification_preferences', {
    p_bill_reminders_enabled:      input.billRemindersEnabled,
    p_bill_remind_days_before:     input.billRemindDaysBefore,
    p_bill_overdue_alerts_enabled: input.billOverdueAlertsEnabled,
    p_timezone:                    getBrowserTimeZone(),
  })
}

// ── Reminder settings card ────────────────────────────────────────────────────

const DAY_OPTIONS = [1, 2, 3, 5, 7, 14]

function Toggle({
  checked, onChange, label, hint,
}: {
  checked:  boolean
  onChange: (v: boolean) => void
  label:    string
  hint:     string
}) {
  return (
    <div className="flex items-center justify-between py-3 border-t border-dark-50 first:border-0">
      <div className="pr-4">
        <p className="text-sm font-semibold text-dark-700">{label}</p>
        <p className="text-xs text-dark-400">{hint}</p>
      </div>
      <label className="relative inline-flex items-center cursor-pointer shrink-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={e => onChange(e.target.checked)}
          className="sr-only peer"
        />
        <div className="w-11 h-6 bg-dark-200 peer-checked:bg-peach-500 rounded-full transition-colors duration-200 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
      </label>
    </div>
  )
}

function BillReminderSettings() {
  const [prefs,   setPrefs]   = useState<NotificationPreferences | null>(null)
  const [failed,  setFailed]  = useState(false)
  const [open,    setOpen]    = useState(false)
  const [saving,  setSaving]  = useState(false)
  const [success, setSuccess] = useState('')
  const [error,   setError]   = useState('')

  useEffect(() => {
    let cancelled = false
    getNotificationPreferences()
      .then(p => { if (!cancelled) setPrefs(p) })
      .catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [])

  if (failed) {
    return (
      <p className="text-xs text-dark-400">
        Reminder settings are unavailable right now.
      </p>
    )
  }
  if (!prefs) {
    return <div className="h-16 bg-white rounded-2xl shadow-card animate-pulse" />
  }

  const dayOptions = DAY_OPTIONS.includes(prefs.billRemindDaysBefore)
    ? DAY_OPTIONS
    : [...DAY_OPTIONS, prefs.billRemindDaysBefore].sort((a, b) => a - b)

  const summary = prefs.billRemindersEnabled
    ? `Reminders on · ${prefs.billRemindDaysBefore} day${prefs.billRemindDaysBefore !== 1 ? 's' : ''} before`
    : 'Reminders off'

  async function handleSave() {
    if (!prefs) return
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      await saveNotificationPreferences({
        billRemindersEnabled:     prefs.billRemindersEnabled,
        billRemindDaysBefore:     prefs.billRemindDaysBefore,
        billOverdueAlertsEnabled: prefs.billOverdueAlertsEnabled,
      })
      setPrefs(await getNotificationPreferences())
      setSuccess('Reminder settings saved')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save your settings. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl shadow-card">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 p-5 text-left"
        aria-expanded={open}
      >
        <div className="w-9 h-9 rounded-xl bg-peach-50 flex items-center justify-center shrink-0">
          <Bell className="w-4 h-4 text-peach-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-dark-800">Reminder settings</p>
          <p className="text-xs text-dark-400 truncate">
            {summary}
            {prefs.billOverdueAlertsEnabled ? ' · overdue alerts on' : ' · overdue alerts off'}
          </p>
        </div>
        <ChevronDown className={cn(
          'w-4 h-4 text-dark-400 transition-transform shrink-0',
          open && 'rotate-180'
        )} />
      </button>

      {open && (
        <div className="px-5 pb-5 animate-fade-in">
          {error   && <div className="mb-3"><Alert type="error"   message={error}   onClose={() => setError('')}   /></div>}
          {success && <div className="mb-3"><Alert type="success" message={success} onClose={() => setSuccess('')} /></div>}

          <Toggle
            checked={prefs.billRemindersEnabled}
            onChange={v => setPrefs({ ...prefs, billRemindersEnabled: v })}
            label="Bill reminders"
            hint="A heads-up before a bill is due, and again on the due date"
          />

          <div className={cn(
            'flex items-center justify-between py-3 border-t border-dark-50',
            !prefs.billRemindersEnabled && 'opacity-50'
          )}>
            <div className="pr-4">
              <p className="text-sm font-semibold text-dark-700">Remind me</p>
              <p className="text-xs text-dark-400">How early to send the heads-up</p>
            </div>
            <select
              value={prefs.billRemindDaysBefore}
              disabled={!prefs.billRemindersEnabled}
              onChange={e => setPrefs({ ...prefs, billRemindDaysBefore: Number(e.target.value) })}
              className="rounded-xl border border-dark-100 bg-white px-3 py-2 text-sm text-dark-800 focus:outline-none focus:ring-2 focus:ring-peach-500"
            >
              {dayOptions.map(d => (
                <option key={d} value={d}>{d} day{d !== 1 ? 's' : ''} before</option>
              ))}
            </select>
          </div>

          <Toggle
            checked={prefs.billOverdueAlertsEnabled}
            onChange={v => setPrefs({ ...prefs, billOverdueAlertsEnabled: v })}
            label="Overdue alerts"
            hint="One alert the day after a bill's due date passes"
          />

          <p className="text-xs text-dark-400 py-3 border-t border-dark-50">
            Reminders follow your timezone ({prefs.timeZone}) and appear in Notifications,
            even when you're not using the app. Each one is sent once per due date.
          </p>

          <Button onClick={handleSave} loading={saving}>
            Save settings
          </Button>
        </div>
      )}
    </div>
  )
}

// ── Form schema ───────────────────────────────────────────────────────────────

const schema = z.object({
  name:          z.string().min(1, 'Enter a bill name'),
  amount:        z.string().min(1, 'Enter an amount').refine(
    v => !isNaN(parseFloat(v)) && parseFloat(v) > 0,
    'Amount must be greater than zero'
  ),
  currency:      z.string().min(1, 'Select a currency'),
  frequency:     z.enum(['daily', 'weekly', 'monthly', 'yearly']),
  next_due_date: z.string().min(1, 'Select a due date'),
  category:      z.string().min(1, 'Select a category'),
  account_id:    z.string().optional(),
})

type FormData = z.infer<typeof schema>

// ── Helpers ───────────────────────────────────────────────────────────────────

// Whole days between two calendar dates (YYYY-MM-DD). Works on the date text
// itself, so it can't be thrown off by timezones or daylight-saving changes.
function dateToDayNumber(dateStr: string): number {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number)
  return Date.UTC(y, m - 1, d) / 86_400_000
}

function getDaysUntil(dateStr: string): number {
  return Math.round(dateToDayNumber(dateStr) - dateToDayNumber(todayISO()))
}

// ── Bill card ─────────────────────────────────────────────────────────────────

interface BillCardProps {
  bill:      RecurringBill
  account:   Account | undefined
  onDelete:  (id: string) => void
  onMarkPaid:(bill: RecurringBill) => void
}

function BillCard({ bill, account, onDelete, onMarkPaid }: BillCardProps) {
  const daysUntil = getDaysUntil(bill.next_due_date)
  const isOverdue = daysUntil < 0
  const isDueToday = daysUntil === 0
  const isDueSoon  = daysUntil > 0 && daysUntil <= 3

  return (
    <div className="bg-white rounded-2xl p-5 shadow-card hover:shadow-card-md transition-shadow">

      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className={cn(
            'w-10 h-10 rounded-xl flex items-center justify-center',
            isOverdue  ? 'bg-danger-50'  :
            isDueToday ? 'bg-warning-50' :
            isDueSoon  ? 'bg-peach-50'   : 'bg-cream-100'
          )}>
            <Receipt className={cn(
              'w-5 h-5',
              isOverdue  ? 'text-danger-500'  :
              isDueToday ? 'text-warning-500' :
              isDueSoon  ? 'text-peach-500'   : 'text-dark-400'
            )} />
          </div>
          <div>
            <p className="text-sm font-bold text-dark-800">{bill.name}</p>
            <p className="text-xs text-dark-400">{bill.category}</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {isOverdue && <Badge label="Overdue" variant="danger" />}
          {isDueToday && <Badge label="Due today" variant="warning" />}
          {isDueSoon && !isDueToday && <Badge label={`${daysUntil}d`} variant="peach" />}
          <button
            onClick={() => onDelete(bill.id)}
            className="p-1.5 rounded-lg text-dark-300 hover:text-danger-500 hover:bg-danger-50 transition-all ml-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Amount */}
      <p className="text-2xl font-bold text-dark-800 mb-3">
        {formatCurrency(parseFloat(bill.amount), bill.currency)}
      </p>

      {/* Details */}
      <div className="space-y-1.5 mb-4">
        <div className="flex items-center gap-2 text-xs text-dark-500">
          <Clock className="w-3.5 h-3.5" />
          <span className="capitalize">{bill.frequency}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-dark-500">
          <Bell className="w-3.5 h-3.5" />
          <span>
            Due {formatDate(bill.next_due_date, 'medium')}
            {daysUntil >= 0
              ? ` (${daysUntil === 0 ? 'today' : `in ${daysUntil} day${daysUntil !== 1 ? 's' : ''}`})`
              : ` (${Math.abs(daysUntil)} day${Math.abs(daysUntil) !== 1 ? 's' : ''} ago)`
            }
          </span>
        </div>
        {account && (
          <div className="flex items-center gap-2 text-xs text-dark-500">
            <CheckCircle className="w-3.5 h-3.5" />
            <span>{account.name}</span>
          </div>
        )}
      </div>

      {/* Mark as paid */}
      <Button
        onClick={() => onMarkPaid(bill)}
        variant="secondary"
        size="sm"
        fullWidth
      >
        <CheckCircle className="w-3.5 h-3.5" />
        Mark as paid
      </Button>
    </div>
  )
}

// ── Add bill form ─────────────────────────────────────────────────────────────

interface AddBillFormProps {
  userId:    string
  accounts:  Account[]
  onSuccess: () => void
  onCancel:  () => void
}

function AddBillForm({ userId, accounts, onSuccess, onCancel }: AddBillFormProps) {
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      frequency:     'monthly',
      next_due_date: todayISO(),
    },
  })

  const selectedFrequency = watch('frequency')

  async function onSubmit(data: FormData) {
    setLoading(true)
    setError('')

    const { error: err } = await (supabase.from('recurring_bills') as any).insert({
      user_id:       userId,
      name:          data.name,
      amount:        data.amount,
      currency:      data.currency,
      frequency:     data.frequency,
      next_due_date: data.next_due_date,
      category:      data.category,
      account_id:    data.account_id || null,
    })

    if (err) {
      setError(err.message)
      setLoading(false)
      return
    }

    onSuccess()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {error && <Alert type="error" message={error} />}

      <Input
        label="Bill name"
        placeholder="e.g. Netflix, Rent"
        error={errors.name?.message}
        {...register('name')}
      />

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Amount"
          type="number"
          placeholder="0.00"
          error={errors.amount?.message}
          {...register('amount')}
        />
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-dark-700">Currency</label>
          <select
            {...register('currency')}
            className="w-full rounded-xl border border-dark-100 bg-white px-4 py-2.5 text-sm text-dark-800 focus:outline-none focus:ring-2 focus:ring-peach-500"
          >
            <option value="">Select</option>
            {SUPPORTED_CURRENCIES.map(c => (
              <option key={c.code} value={c.code}>{c.code}</option>
            ))}
          </select>
          {errors.currency && (
            <p className="text-xs text-danger-500">{errors.currency.message}</p>
          )}
        </div>
      </div>

      {/* Frequency */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-dark-700">Frequency</label>
        <div className="grid grid-cols-4 gap-1.5">
          {(['daily', 'weekly', 'monthly', 'yearly'] as const).map(f => (
            <button
              key={f}
              type="button"
              onClick={() => setValue('frequency', f)}
              className={cn(
                'py-2 rounded-xl border text-xs font-semibold transition-all capitalize',
                selectedFrequency === f
                  ? 'border-peach-500 bg-peach-50 text-peach-700'
                  : 'border-dark-100 text-dark-500 hover:border-peach-300'
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <Input
        label="Next due date"
        type="date"
        error={errors.next_due_date?.message}
        {...register('next_due_date')}
      />

      {/* Category */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-dark-700">Category</label>
        <select
          {...register('category')}
          className="w-full rounded-xl border border-dark-100 bg-white px-4 py-2.5 text-sm text-dark-800 focus:outline-none focus:ring-2 focus:ring-peach-500"
        >
          <option value="">Select category</option>
          {EXPENSE_CATEGORIES.map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        {errors.category && (
          <p className="text-xs text-danger-500">{errors.category.message}</p>
        )}
      </div>

      {/* Account (optional) */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-dark-700">
          Account <span className="text-dark-400 font-normal">(optional)</span>
        </label>
        <select
          {...register('account_id')}
          className="w-full rounded-xl border border-dark-100 bg-white px-4 py-2.5 text-sm text-dark-800 focus:outline-none focus:ring-2 focus:ring-peach-500"
        >
          <option value="">None</option>
          {accounts.filter(a => !a.is_archived).map(a => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel} className="flex-1">
          Cancel
        </Button>
        <Button type="submit" loading={loading} className="flex-1">
          Add bill
        </Button>
      </div>
    </form>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function BillsPage() {
  const { user } = useAuth()

  const [bills,      setBills]      = useState<RecurringBill[]>([])
  const [accounts,   setAccounts]   = useState<Account[]>([])
  const [loading,    setLoading]    = useState(true)
  const [modalOpen,  setModalOpen]  = useState(false)
  const [error,      setError]      = useState('')

  useEffect(() => {
    if (user) fetchData()
  }, [user])

  async function fetchData() {
    setLoading(true)

    const { data: b } = await supabase
      .from('recurring_bills')
      .select('*')
      .eq('user_id', user!.id)
      .eq('is_active', true)
      .order('next_due_date', { ascending: true })

    const { data: a } = await supabase
      .from('accounts')
      .select('*')
      .eq('user_id', user!.id)

    setBills((b ?? []) as RecurringBill[])
    setAccounts((a ?? []) as Account[])
    setLoading(false)
  }

  async function handleDelete(billId: string) {
    const { error: err } = await supabase
      .from('recurring_bills')
      .delete()
      .eq('id', billId)
      .eq('user_id', user!.id)

    if (err) {
      setError(err.message)
      return
    }

    setBills(prev => prev.filter(b => b.id !== billId))
  }

  async function handleMarkPaid(bill: RecurringBill) {
    try {
      // The database moves the due date forward (correct month-end handling)
      const nextDate = await markBillPaid(bill.id)
      setBills(prev => prev.map(b =>
        b.id === bill.id ? { ...b, next_due_date: nextDate } : b
      ))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not mark the bill as paid')
    }
  }

  const accountMap = Object.fromEntries(accounts.map(a => [a.id, a]))
  const overdue    = bills.filter(b => getDaysUntil(b.next_due_date) < 0)
  const dueSoon    = bills.filter(b => {
    const d = getDaysUntil(b.next_due_date)
    return d >= 0 && d <= 7
  })
  const upcoming   = bills.filter(b => getDaysUntil(b.next_due_date) > 7)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-peach-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-dark-800">Bills & Reminders</h2>
          <p className="text-dark-400 text-sm mt-0.5">
            {bills.length} bill{bills.length !== 1 ? 's' : ''}
            {overdue.length > 0 && (
              <span className="text-danger-500 ml-2">· {overdue.length} overdue</span>
            )}
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="w-4 h-4" /> Add bill
        </Button>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError('')} />}

      {/* Reminder settings */}
      <BillReminderSettings />

      {overdue.length > 0 && (
        <Alert
          type="error"
          message={`${overdue.length} bill${overdue.length !== 1 ? 's are' : ' is'} overdue: ${overdue.map(b => b.name).join(', ')}`}
        />
      )}

      {/* Overdue */}
      {overdue.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-danger-500 mb-3">Overdue</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {overdue.map(b => (
              <BillCard
                key={b.id}
                bill={b}
                account={accountMap[b.account_id ?? '']}
                onDelete={handleDelete}
                onMarkPaid={handleMarkPaid}
              />
            ))}
          </div>
        </div>
      )}

      {/* Due soon */}
      {dueSoon.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-dark-500 mb-3">Due within 7 days</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {dueSoon.map(b => (
              <BillCard
                key={b.id}
                bill={b}
                account={accountMap[b.account_id ?? '']}
                onDelete={handleDelete}
                onMarkPaid={handleMarkPaid}
              />
            ))}
          </div>
        </div>
      )}

      {/* Upcoming */}
      {upcoming.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-dark-500 mb-3">Upcoming</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {upcoming.map(b => (
              <BillCard
                key={b.id}
                bill={b}
                account={accountMap[b.account_id ?? '']}
                onDelete={handleDelete}
                onMarkPaid={handleMarkPaid}
              />
            ))}
          </div>
        </div>
      )}

      {/* Empty */}
      {bills.length === 0 && (
        <div className="text-center py-16">
          <div className="w-16 h-16 rounded-2xl bg-cream-200 flex items-center justify-center mx-auto mb-4">
            <Receipt className="w-8 h-8 text-dark-300" />
          </div>
          <h3 className="text-lg font-bold text-dark-700 mb-1">No bills yet</h3>
          <p className="text-dark-400 text-sm mb-4">
            Track your recurring payments and get reminders
          </p>
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" /> Add your first bill
          </Button>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add recurring bill"
        size="lg"
      >
        <AddBillForm
          userId={user!.id}
          accounts={accounts}
          onSuccess={() => { setModalOpen(false); fetchData() }}
          onCancel={() => setModalOpen(false)}
        />
      </Modal>

    </div>
  )
}
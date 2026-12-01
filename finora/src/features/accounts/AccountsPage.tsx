import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plus, Wallet, TrendingUp, TrendingDown,
  Archive, MoreVertical, Building2, History, ArrowLeftRight
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { formatCurrency, cn } from '@/lib/utils'
import { SUPPORTED_CURRENCIES, ACCOUNT_TYPES } from '@/lib/constants'
import type { Account, Transaction, Transfer } from '@/types'
import Button       from '@/components/ui/Button'
import Input        from '@/components/ui/Input'
import Modal        from '@/components/ui/Modal'
import Alert        from '@/components/ui/Alert'
import Badge        from '@/components/ui/Badge'
import ConfirmModal from '@/components/ui/ConfirmModal'
import AccountActivityModal from './AccountActivityModal'

// ── Form schema ───────────────────────────────────────────────────────────────

const schema = z.object({
  name:            z.string().min(1, 'Account name is required'),
  type:            z.enum(['bank', 'cash', 'mobile_money', 'investment', 'credit']),
  currency:        z.string().min(1, 'Currency is required'),
  opening_balance: z.string().optional().refine(
    v => !v || !isNaN(parseFloat(v)),
    'Enter a valid number'
  ),
  color: z.string().optional(),
})

type FormData = z.infer<typeof schema>

// ── Constants ─────────────────────────────────────────────────────────────────

const TYPE_CONFIG: Record<string, {
  label: string
  badge: 'peach' | 'success' | 'warning' | 'danger' | 'default'
}> = {
  bank:         { label: 'Bank',         badge: 'peach'   },
  cash:         { label: 'Cash',         badge: 'success' },
  mobile_money: { label: 'Mobile Money', badge: 'warning' },
  investment:   { label: 'Investment',   badge: 'default' },
  credit:       { label: 'Credit',       badge: 'danger'  },
}

const ACCOUNT_COLORS = [
  '#F97316', '#22C55E', '#3B82F6',
  '#A78BFA', '#F472B6', '#FB923C',
  '#14B8A6', '#EAB308', '#EC4899',
]

// ── Account card ──────────────────────────────────────────────────────────────

interface AccountCardProps {
  account:   Account
  balance:   number
  income:    number
  expenses:  number
  onArchive: (id: string) => void
  onViewActivity: (id: string) => void
  onTransfer?: (id: string) => void
}

function AccountCard({
  account,
  balance,
  income,
  expenses,
  onArchive,
  onViewActivity,
  onTransfer,
}: AccountCardProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const cfg = TYPE_CONFIG[account.type] ?? {
    label: account.type,
    badge: 'default' as const,
  }

  return (
    <div className="bg-white rounded-2xl p-5 shadow-card hover:shadow-card-md transition-shadow">

      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: (account.color ?? '#F97316') + '25' }}
          >
            <Wallet
              className="w-5 h-5"
              style={{ color: account.color ?? '#F97316' }}
            />
          </div>
          <div>
            <p className="text-sm font-bold text-dark-800">{account.name}</p>
            <Badge label={cfg.label} variant={cfg.badge} />
          </div>
        </div>

        <div className="relative">
          <button
            onClick={() => setMenuOpen(o => !o)}
            className="p-1.5 rounded-lg text-dark-400 hover:bg-dark-50 transition-colors"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 top-8 bg-white rounded-xl shadow-card-md border border-dark-100 py-1 z-20 min-w-44">
                <button
                  onClick={() => {
                    onViewActivity(account.id)
                    setMenuOpen(false)
                  }}
                  className="flex items-center gap-2 px-4 py-2 text-sm text-dark-600 hover:bg-cream-100 w-full text-left"
                >
                  <History className="w-4 h-4" />
                  View activity
                </button>
                {onTransfer && (
                  <button
                    onClick={() => {
                      onTransfer(account.id)
                      setMenuOpen(false)
                    }}
                    className="flex items-center gap-2 px-4 py-2 text-sm text-dark-600 hover:bg-cream-100 w-full text-left"
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                    Transfer from here
                  </button>
                )}
                <button
                  onClick={() => {
                    onArchive(account.id)
                    setMenuOpen(false)
                  }}
                  className="flex items-center gap-2 px-4 py-2 text-sm text-dark-600 hover:bg-cream-100 w-full text-left"
                >
                  <Archive className="w-4 h-4" />
                  Archive
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Balance */}
      <div className="mb-4">
        <p className="text-xs text-dark-400 mb-1">Current balance</p>
        <p className={cn(
          'text-2xl font-bold',
          balance < 0 ? 'text-danger-600' : 'text-dark-800'
        )}>
          {formatCurrency(balance, account.currency)}
        </p>
        <p className="text-xs text-dark-400 mt-0.5">{account.currency}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 pt-4 border-t border-dark-50">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-success-50 flex items-center justify-center">
            <TrendingUp className="w-3.5 h-3.5 text-success-600" />
          </div>
          <div>
            <p className="text-xs text-dark-400">Income</p>
            <p className="text-xs font-bold text-success-600">
              {formatCurrency(income, account.currency, { compact: true })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-danger-50 flex items-center justify-center">
            <TrendingDown className="w-3.5 h-3.5 text-danger-600" />
          </div>
          <div>
            <p className="text-xs text-dark-400">Expenses</p>
            <p className="text-xs font-bold text-danger-600">
              {formatCurrency(expenses, account.currency, { compact: true })}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Add account form ──────────────────────────────────────────────────────────

interface AddAccountFormProps {
  userId:    string
  onSuccess: () => void
  onCancel:  () => void
}

function AddAccountForm({ userId, onSuccess, onCancel }: AddAccountFormProps) {
  const [loading,       setLoading]       = useState(false)
  const [error,         setError]         = useState('')
  const [selectedColor, setSelectedColor] = useState(ACCOUNT_COLORS[0])

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { color: ACCOUNT_COLORS[0] },
  })

  const selectedType = watch('type')

  async function onSubmit(data: FormData) {
    setLoading(true)
    setError('')

    const { error: err } = await (supabase.from('accounts') as any).insert({
      user_id:         userId,
      name:            data.name,
      type:            data.type,
      currency:        data.currency,
      opening_balance: data.opening_balance ?? '0',
      color:           selectedColor,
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
        label="Account name"
        placeholder="e.g. GTBank Savings"
        leftIcon={<Building2 className="w-4 h-4" />}
        error={errors.name?.message}
        {...register('name')}
      />

      {/* Account type */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-dark-700">Account type</label>
        <div className="grid grid-cols-2 gap-2">
          {ACCOUNT_TYPES.map(t => (
            <button
              key={t.value}
              type="button"
              onClick={() => setValue('type', t.value)}
              className={cn(
                'p-3 rounded-xl border text-sm font-medium transition-all duration-200 text-left',
                selectedType === t.value
                  ? 'border-peach-500 bg-peach-50 text-peach-700'
                  : 'border-dark-100 bg-white hover:border-peach-300 text-dark-600'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        {errors.type && (
          <p className="text-xs text-danger-500">{errors.type.message}</p>
        )}
      </div>

      {/* Currency */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-dark-700">Currency</label>
        <select
          {...register('currency')}
          className="w-full rounded-xl border border-dark-100 bg-white px-4 py-2.5 text-sm text-dark-800 focus:outline-none focus:ring-2 focus:ring-peach-500"
        >
          <option value="">Select currency</option>
          {SUPPORTED_CURRENCIES.map(c => (
            <option key={c.code} value={c.code}>
              {c.code} — {c.name}
            </option>
          ))}
        </select>
        {errors.currency && (
          <p className="text-xs text-danger-500">{errors.currency.message}</p>
        )}
      </div>

      <Input
        label="Opening balance (optional)"
        type="number"
        placeholder="0.00"
        hint="For credit accounts, enter the amount you currently owe"
        error={errors.opening_balance?.message}
        {...register('opening_balance')}
      />

      {/* Color picker */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-dark-700">Colour</label>
        <div className="flex items-center gap-2 flex-wrap">
          {ACCOUNT_COLORS.map(color => (
            <button
              key={color}
              type="button"
              onClick={() => {
                setSelectedColor(color)
                setValue('color', color)
              }}
              className={cn(
                'w-7 h-7 rounded-full transition-all duration-200',
                selectedColor === color &&
                  'ring-2 ring-offset-2 ring-dark-400 scale-110'
              )}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <Button
          type="button"
          variant="secondary"
          onClick={onCancel}
          className="flex-1"
        >
          Cancel
        </Button>
        <Button type="submit" loading={loading} className="flex-1">
          Add account
        </Button>
      </div>
    </form>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function AccountsPage() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const currency = profile?.default_currency ?? 'NGN'
  const [activityId, setActivityId] = useState<string | null>(null)

  const [accounts,     setAccounts]     = useState<Account[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [transfers,    setTransfers]    = useState<Transfer[]>([])
  const [loading,      setLoading]      = useState(true)
  const [modalOpen,    setModalOpen]    = useState(false)
  const [error,        setError]        = useState('')
  const [archiveId,    setArchiveId]    = useState<string | null>(null)
  const [archiving,    setArchiving]    = useState(false)

  useEffect(() => {
    if (user) fetchData()
  }, [user])

  async function fetchData() {
    setLoading(true)

    const { data: accs } = await supabase
      .from('accounts')
      .select('*')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: true })

    const { data: txs } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user!.id)

    const { data: tfrs } = await supabase
      .from('transfers')
      .select('*')
      .eq('user_id', user!.id)

    setAccounts((accs ?? []) as Account[])
    setTransactions((txs ?? []) as Transaction[])
    setTransfers((tfrs ?? []) as Transfer[])
    setLoading(false)
  }

  async function handleArchive() {
    if (!archiveId) return
    setArchiving(true)

    const { error: err } = await (supabase.from('accounts') as any)
      .update({ is_archived: true })
      .eq('id', archiveId)
      .eq('user_id', user!.id)

    if (err) {
      setError(err.message)
      setArchiving(false)
      return
    }

    setAccounts(prev => prev.filter(a => a.id !== archiveId))
    setArchiveId(null)
    setArchiving(false)
  }

  function getStats(targetId: string) {
    let balance  = 0
    let income   = 0
    let expenses = 0

    const acc = accounts.find(a => a.id === targetId)
    if (acc) balance = parseFloat(acc.opening_balance ?? '0')

    // Add transactions
    for (const tx of transactions) {
      if (tx.account_id !== targetId) continue
      const amt = parseFloat(tx.account_amount ?? '0')
      if (tx.type === 'income') {
        income  += amt
        balance += amt
      } else {
        expenses += amt
        balance  -= amt
      }
    }

    // Add transfers
    for (const tf of transfers) {
      if (tf.from_account_id === targetId) {
        balance -= parseFloat(tf.from_amount ?? '0')
      }
      if (tf.to_account_id === targetId) {
        balance += parseFloat(tf.to_amount ?? '0')
      }
    }

    return { balance, income, expenses }
  }

  const activeAccounts   = accounts.filter(a => !a.is_archived)
  const archivedAccounts = accounts.filter(a =>  a.is_archived)

  const totalBalance = activeAccounts.reduce(
    (sum, acc) => sum + getStats(acc.id).balance,
    0
  )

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
          <h2 className="text-2xl font-bold text-dark-800">Accounts</h2>
          <p className="text-dark-400 text-sm mt-0.5">
            {activeAccounts.length} active account{activeAccounts.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeAccounts.length >= 2 && (
            <Button variant="secondary" onClick={() => navigate('/transfers')}>
              <ArrowLeftRight className="w-4 h-4" /> Transfer
            </Button>
          )}
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" /> Add account
          </Button>
        </div>
      </div>

      {error && (
        <Alert type="error" message={error} onClose={() => setError('')} />
      )}

      {/* Summary */}
      {activeAccounts.length > 0 && (
        <div className="bg-gradient-dark rounded-2xl p-6 text-white">
          <p className="text-dark-300 text-sm font-medium mb-1">Total Net Worth</p>
          <p className="text-3xl font-bold">
            {formatCurrency(totalBalance, currency)}
          </p>
          <p className="text-dark-400 text-xs mt-1">
            Across {activeAccounts.length} account{activeAccounts.length !== 1 ? 's' : ''}
          </p>
        </div>
      )}

      {/* Active accounts */}
      {activeAccounts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeAccounts.map(acc => {
            const stats = getStats(acc.id)
            return (
              <AccountCard
                key={acc.id}
                account={acc}
                balance={stats.balance}
                income={stats.income}
                expenses={stats.expenses}
                onArchive={(id) => setArchiveId(id)}
                onViewActivity={(id) => setActivityId(id)}
                onTransfer={
                  activeAccounts.length >= 2 && acc.type !== 'credit'
                    ? (id) => navigate(`/transfers?from=${id}`)
                    : undefined
                }
              />
            )
          })}
        </div>
      ) : (
        <div className="text-center py-16">
          <div className="w-16 h-16 rounded-2xl bg-cream-200 flex items-center justify-center mx-auto mb-4">
            <Wallet className="w-8 h-8 text-dark-300" />
          </div>
          <h3 className="text-lg font-bold text-dark-700 mb-1">No accounts yet</h3>
          <p className="text-dark-400 text-sm mb-4">
            Add your bank accounts, cash or mobile money wallets
          </p>
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" /> Add your first account
          </Button>
        </div>
      )}

      {/* Archived */}
      {archivedAccounts.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-dark-400 mb-3">
            Archived ({archivedAccounts.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 opacity-60">
            {archivedAccounts.map(acc => {
              const stats = getStats(acc.id)
              return (
                <AccountCard
                  key={acc.id}
                  account={acc}
                  balance={stats.balance}
                  income={stats.income}
                  expenses={stats.expenses}
                  onArchive={() => {}}
                  onViewActivity={(id) => setActivityId(id)}
                />
              )
            })}
          </div>
        </div>
      )}

      {/* Add account modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add account"
      >
        <AddAccountForm
          userId={user!.id}
          onSuccess={() => {
            setModalOpen(false)
            fetchData()
          }}
          onCancel={() => setModalOpen(false)}
        />
      </Modal>

      {/* Account activity (transactions + transfers) */}
      <AccountActivityModal
        open={!!activityId}
        account={accounts.find(a => a.id === activityId) ?? null}
        accounts={accounts}
        onClose={() => setActivityId(null)}
      />

      {/* Confirm archive */}
      <ConfirmModal
        open={!!archiveId}
        onClose={() => setArchiveId(null)}
        onConfirm={handleArchive}
        title="Archive account"
        message="This account will be archived and hidden from your main view. You can still see it in the archived section."
        confirmLabel="Archive"
        loading={archiving}
        variant="primary"
      />

    </div>
  )
}
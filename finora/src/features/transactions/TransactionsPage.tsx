import { useEffect, useState } from 'react'
import {
  Plus, TrendingUp, TrendingDown, Search,
  Filter, Trash2, ArrowLeftRight
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { formatCurrency, formatDate, cn } from '@/lib/utils'
import { todayISO } from '@/lib/dates'
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, SUPPORTED_CURRENCIES } from '@/lib/constants'
import type { Account, Transaction } from '@/types'
import Button       from '@/components/ui/Button'
import Input        from '@/components/ui/Input'
import Modal        from '@/components/ui/Modal'
import Alert        from '@/components/ui/Alert'
import ConfirmModal from '@/components/ui/ConfirmModal'

// ── Form schema ───────────────────────────────────────────────────────────────

const schema = z.object({
  account_id: z.string().min(1, 'Select an account'),
  type:       z.enum(['income', 'expense']),
  amount:     z.string().min(1, 'Enter an amount').refine(
    v => !isNaN(parseFloat(v)) && parseFloat(v) > 0,
    'Amount must be greater than zero'
  ),
  currency:  z.string().min(1, 'Select a currency'),
  category:  z.string().min(1, 'Select a category'),
  date:      z.string().min(1, 'Select a date'),
  note:      z.string().optional(),
})

type FormData = z.infer<typeof schema>

// ── Add transaction form ──────────────────────────────────────────────────────

interface AddTransactionFormProps {
  userId:    string
  accounts:  Account[]
  onSuccess: () => void
  onCancel:  () => void
}

function AddTransactionForm({
  userId,
  accounts,
  onSuccess,
  onCancel,
}: AddTransactionFormProps) {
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
      type:     'expense',
      date:     todayISO(),
      currency: '',
    },
  })

  const selectedType      = watch('type')
  const selectedAccountId = watch('account_id')
  const categories        = selectedType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES

  useEffect(() => {
    const acc = accounts.find(a => a.id === selectedAccountId)
    if (acc) setValue('currency', acc.currency)
  }, [selectedAccountId, accounts, setValue])

  async function onSubmit(data: FormData) {
    setLoading(true)
    setError('')

    const acc = accounts.find(a => a.id === data.account_id)
    if (!acc) {
      setError('Account not found')
      setLoading(false)
      return
    }

    const { error: err } = await (supabase.from('transactions') as any).insert({
      user_id:          userId,
      account_id:       data.account_id,
      type:             data.type,
      amount:           data.amount,
      currency:         data.currency,
      account_amount:   data.amount,
      account_currency: acc.currency,
      category:         data.category,
      note:             data.note ?? null,
      date:             data.date,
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

      {/* Type toggle */}
      <div className="flex rounded-xl border border-dark-100 p-1 gap-1">
        {(['expense', 'income'] as const).map(t => (
          <button
            key={t}
            type="button"
            onClick={() => setValue('type', t)}
            className={cn(
              'flex-1 py-2 rounded-lg text-sm font-semibold transition-all duration-200 capitalize',
              selectedType === t
                ? t === 'income'
                  ? 'bg-success-500 text-white'
                  : 'bg-danger-500 text-white'
                : 'text-dark-400 hover:text-dark-600'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Account */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-dark-700">Account</label>
        <select
          {...register('account_id')}
          className="w-full rounded-xl border border-dark-100 bg-white px-4 py-2.5 text-sm text-dark-800 focus:outline-none focus:ring-2 focus:ring-peach-500"
        >
          <option value="">Select account</option>
          {accounts.filter(a => !a.is_archived).map(a => (
            <option key={a.id} value={a.id}>
              {a.name} ({a.currency})
            </option>
          ))}
        </select>
        {errors.account_id && (
          <p className="text-xs text-danger-500">{errors.account_id.message}</p>
        )}
      </div>

      {/* Amount + currency */}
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
            <option value="">Currency</option>
            {SUPPORTED_CURRENCIES.map(c => (
              <option key={c.code} value={c.code}>{c.code}</option>
            ))}
          </select>
          {errors.currency && (
            <p className="text-xs text-danger-500">{errors.currency.message}</p>
          )}
        </div>
      </div>

      {/* Category */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-dark-700">Category</label>
        <select
          {...register('category')}
          className="w-full rounded-xl border border-dark-100 bg-white px-4 py-2.5 text-sm text-dark-800 focus:outline-none focus:ring-2 focus:ring-peach-500"
        >
          <option value="">Select category</option>
          {categories.map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        {errors.category && (
          <p className="text-xs text-danger-500">{errors.category.message}</p>
        )}
      </div>

      {/* Date */}
      <Input
        label="Date"
        type="date"
        error={errors.date?.message}
        {...register('date')}
      />

      {/* Note */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-dark-700">
          Note <span className="text-dark-400 font-normal">(optional)</span>
        </label>
        <textarea
          {...register('note')}
          rows={2}
          placeholder="Add a note..."
          className="w-full rounded-xl border border-dark-100 bg-white px-4 py-2.5 text-sm text-dark-800 placeholder:text-dark-300 resize-none focus:outline-none focus:ring-2 focus:ring-peach-500"
        />
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel} className="flex-1">
          Cancel
        </Button>
        <Button type="submit" loading={loading} className="flex-1">
          Add transaction
        </Button>
      </div>
    </form>
  )
}

// ── Transaction row ───────────────────────────────────────────────────────────

interface TransactionRowProps {
  tx:       Transaction
  account:  Account | undefined
  onDelete: (id: string) => void
}

function TransactionRow({ tx, account, onDelete }: TransactionRowProps) {
  return (
    <div className="flex items-center gap-3 py-3.5 border-b border-dark-50 last:border-0 group">

      <div className={cn(
        'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
        tx.type === 'income'
          ? 'bg-success-50 text-success-600'
          : 'bg-danger-50 text-danger-600'
      )}>
        {tx.type === 'income'
          ? <TrendingUp className="w-4 h-4" />
          : <TrendingDown className="w-4 h-4" />
        }
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-dark-800">{tx.category}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs text-dark-400">
            {formatDate(tx.date, 'medium')}
          </span>
          {account && (
            <>
              <span className="text-dark-200">·</span>
              <span className="text-xs text-dark-400">{account.name}</span>
            </>
          )}
          {tx.note && (
            <>
              <span className="text-dark-200">·</span>
              <span className="text-xs text-dark-300 truncate max-w-24">
                {tx.note}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="text-right shrink-0">
        <p className={cn(
          'text-sm font-bold',
          tx.type === 'income' ? 'text-success-600' : 'text-danger-600'
        )}>
          {tx.type === 'income' ? '+' : '-'}
          {formatCurrency(parseFloat(tx.account_amount), tx.account_currency)}
        </p>
        {tx.currency !== tx.account_currency && (
          <p className="text-xs text-dark-400">
            {formatCurrency(parseFloat(tx.amount), tx.currency)}
          </p>
        )}
      </div>

      <button
        onClick={() => onDelete(tx.id)}
        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-dark-300 hover:text-danger-500 hover:bg-danger-50 transition-all ml-1 shrink-0"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function TransactionsPage() {
  const { user, profile } = useAuth()
  const currency = profile?.default_currency ?? 'NGN'

  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [accounts,     setAccounts]     = useState<Account[]>([])
  const [loading,      setLoading]      = useState(true)
  const [modalOpen,    setModalOpen]    = useState(false)
  const [error,        setError]        = useState('')
  const [deleteId,     setDeleteId]     = useState<string | null>(null)
  const [deleting,     setDeleting]     = useState(false)

  // Filters
  const [search,      setSearch]      = useState('')
  const [filterType,  setFilterType]  = useState<'all' | 'income' | 'expense'>('all')
  const [filterMonth, setFilterMonth] = useState(() => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })

  useEffect(() => {
    if (user) fetchData()
  }, [user])

  async function fetchData() {
    setLoading(true)

    const { data: accs } = await supabase
      .from('accounts')
      .select('*')
      .eq('user_id', user!.id)

    const { data: txs } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user!.id)
      .order('date', { ascending: false })
      .limit(100)

    setAccounts((accs ?? []) as Account[])
    setTransactions((txs ?? []) as Transaction[])
    setLoading(false)
  }

  async function handleDelete() {
    if (!deleteId) return
    setDeleting(true)

    const { error: err } = await supabase
      .from('transactions')
      .delete()
      .eq('id', deleteId)
      .eq('user_id', user!.id)

    if (err) {
      setError(err.message)
      setDeleting(false)
      return
    }

    setTransactions(prev => prev.filter(t => t.id !== deleteId))
    setDeleteId(null)
    setDeleting(false)
  }

  // Filter transactions
  const filtered = transactions.filter(tx => {
    const txMonth = tx.date.slice(0, 7)
    if (filterMonth && txMonth !== filterMonth) return false
    if (filterType !== 'all' && tx.type !== filterType) return false
    if (search) {
      const q = search.toLowerCase()
      if (
        !tx.category.toLowerCase().includes(q) &&
        !(tx.note ?? '').toLowerCase().includes(q)
      ) return false
    }
    return true
  })

  const filteredIncome = filtered
    .filter(t => t.type === 'income')
    .reduce((s, t) => s + parseFloat(t.account_amount), 0)

  const filteredExpenses = filtered
    .filter(t => t.type === 'expense')
    .reduce((s, t) => s + parseFloat(t.account_amount), 0)

  const accountMap = Object.fromEntries(accounts.map(a => [a.id, a]))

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
          <h2 className="text-2xl font-bold text-dark-800">Transactions</h2>
          <p className="text-dark-400 text-sm mt-0.5">
            {filtered.length} transaction{filtered.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="w-4 h-4" /> Add
        </Button>
      </div>

      {error && (
        <Alert type="error" message={error} onClose={() => setError('')} />
      )}

      {/* Summary */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl p-4 shadow-card">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-lg bg-success-50 flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5 text-success-600" />
            </div>
            <span className="text-xs text-dark-400 font-medium">Income</span>
          </div>
          <p className="text-xl font-bold text-success-600">
            {formatCurrency(filteredIncome, currency, { compact: true })}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-card">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-lg bg-danger-50 flex items-center justify-center">
              <TrendingDown className="w-3.5 h-3.5 text-danger-600" />
            </div>
            <span className="text-xs text-dark-400 font-medium">Expenses</span>
          </div>
          <p className="text-xl font-bold text-danger-600">
            {formatCurrency(filteredExpenses, currency, { compact: true })}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 shadow-card space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
          <input
            type="text"
            placeholder="Search by category or note..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-dark-100 text-sm text-dark-800 placeholder:text-dark-300 focus:outline-none focus:ring-2 focus:ring-peach-500"
          />
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex rounded-xl border border-dark-100 p-0.5 gap-0.5">
            {(['all', 'income', 'expense'] as const).map(t => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all capitalize',
                  filterType === t
                    ? 'bg-peach-500 text-white'
                    : 'text-dark-400 hover:text-dark-600'
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-dark-400" />
            <input
              type="month"
              value={filterMonth}
              onChange={e => setFilterMonth(e.target.value)}
              className="rounded-xl border border-dark-100 px-3 py-1.5 text-xs text-dark-700 focus:outline-none focus:ring-2 focus:ring-peach-500"
            />
          </div>
        </div>
      </div>

      {/* Transaction list */}
      <div className="bg-white rounded-2xl shadow-card">
        {filtered.length > 0 ? (
          <div className="px-5">
            {filtered.map(tx => (
              <TransactionRow
                key={tx.id}
                tx={tx}
                account={accountMap[tx.account_id]}
                onDelete={(id) => setDeleteId(id)}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-2xl bg-cream-200 flex items-center justify-center mx-auto mb-4">
              <ArrowLeftRight className="w-8 h-8 text-dark-300" />
            </div>
            <h3 className="text-lg font-bold text-dark-700 mb-1">
              No transactions found
            </h3>
            <p className="text-dark-400 text-sm mb-4">
              {search || filterType !== 'all'
                ? 'Try adjusting your filters'
                : 'Add your first income or expense'
              }
            </p>
            {!search && filterType === 'all' && (
              <Button onClick={() => setModalOpen(true)}>
                <Plus className="w-4 h-4" /> Add transaction
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Add transaction modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add transaction"
        size="lg"
      >
        <AddTransactionForm
          userId={user!.id}
          accounts={accounts}
          onSuccess={() => { setModalOpen(false); fetchData() }}
          onCancel={() => setModalOpen(false)}
        />
      </Modal>

      {/* Confirm delete */}
      <ConfirmModal
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete transaction"
        message="This transaction will be permanently deleted. This cannot be undone."
        confirmLabel="Delete"
        loading={deleting}
      />

    </div>
  )
}
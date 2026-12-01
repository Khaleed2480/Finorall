import { useEffect, useState } from 'react'
import { Plus, PieChart, Trash2, AlertCircle } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { formatCurrency, cn } from '@/lib/utils'
import { EXPENSE_CATEGORIES, SUPPORTED_CURRENCIES } from '@/lib/constants'
import type { Budget, Transaction } from '@/types'
import Button from '@/components/ui/Button'
import Input  from '@/components/ui/Input'
import Modal  from '@/components/ui/Modal'
import Alert  from '@/components/ui/Alert'

// ── Form schema ───────────────────────────────────────────────────────────────

const schema = z.object({
  category:     z.string().min(1, 'Select a category'),
  limit_amount: z.string().min(1, 'Enter a limit').refine(
    v => !isNaN(parseFloat(v)) && parseFloat(v) > 0,
    'Amount must be greater than zero'
  ),
  currency: z.string().min(1, 'Select a currency'),
  period:   z.enum(['weekly', 'monthly']),
})

type FormData = z.infer<typeof schema>

// ── Helpers ───────────────────────────────────────────────────────────────────

function getPeriodDates(period: 'weekly' | 'monthly') {
  const now = new Date()

  if (period === 'monthly') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1)
    const end   = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    return {
      start: start.toISOString().split('T')[0],
      end:   end.toISOString().split('T')[0],
    }
  }

  // Weekly — Monday to Sunday
  const day  = now.getDay()
  const diff = now.getDate() - day + (day === 0 ? -6 : 1)
  const start = new Date(now.setDate(diff))
  const end   = new Date(start)
  end.setDate(start.getDate() + 6)
  return {
    start: start.toISOString().split('T')[0],
    end:   end.toISOString().split('T')[0],
  }
}

// ── Budget card ───────────────────────────────────────────────────────────────

interface BudgetCardProps {
  budget:   Budget
  spent:    number
  onDelete: (id: string) => void
}

function BudgetCard({ budget, spent, onDelete }: BudgetCardProps) {
  const limit   = parseFloat(budget.limit_amount)
  const pct     = Math.min((spent / limit) * 100, 100)
  const over    = spent > limit
  const warning = pct >= 80 && !over

  return (
    <div className="bg-white rounded-2xl p-5 shadow-card hover:shadow-card-md transition-shadow">

      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-sm font-bold text-dark-800">{budget.category}</p>
          <p className="text-xs text-dark-400 mt-0.5 capitalize">{budget.period}</p>
        </div>
        <div className="flex items-center gap-2">
          {over && (
            <div className="flex items-center gap-1 bg-danger-50 text-danger-600 text-xs font-semibold px-2 py-1 rounded-full">
              <AlertCircle className="w-3 h-3" />
              Over budget
            </div>
          )}
          {warning && (
            <div className="flex items-center gap-1 bg-warning-50 text-warning-600 text-xs font-semibold px-2 py-1 rounded-full">
              <AlertCircle className="w-3 h-3" />
              Near limit
            </div>
          )}
          <button
            onClick={() => onDelete(budget.id)}
            className="p-1.5 rounded-lg text-dark-300 hover:text-danger-500 hover:bg-danger-50 transition-all"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mb-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs text-dark-400">Spent</span>
          <span className="text-xs font-semibold text-dark-600">
            {Math.round(pct)}%
          </span>
        </div>
        <div className="w-full h-2 bg-dark-100 rounded-full overflow-hidden">
          <div
            className={cn(
              'h-full rounded-full transition-all duration-500',
              over    ? 'bg-danger-500' :
              warning ? 'bg-warning-500' :
                        'bg-peach-500'
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Amounts */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-dark-400">Spent</p>
          <p className={cn(
            'text-base font-bold',
            over ? 'text-danger-600' : 'text-dark-800'
          )}>
            {formatCurrency(spent, budget.currency)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-dark-400">Limit</p>
          <p className="text-base font-bold text-dark-800">
            {formatCurrency(limit, budget.currency)}
          </p>
        </div>
      </div>

      {/* Remaining */}
      <div className={cn(
        'mt-3 pt-3 border-t border-dark-50 text-center',
      )}>
        <p className="text-xs text-dark-400">
          {over
            ? `${formatCurrency(spent - limit, budget.currency)} over budget`
            : `${formatCurrency(limit - spent, budget.currency)} remaining`
          }
        </p>
      </div>
    </div>
  )
}

// ── Add budget form ───────────────────────────────────────────────────────────

interface AddBudgetFormProps {
  userId:    string
  onSuccess: () => void
  onCancel:  () => void
}

function AddBudgetForm({ userId, onSuccess, onCancel }: AddBudgetFormProps) {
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
    defaultValues: { period: 'monthly' },
  })

  const selectedPeriod = watch('period')

  async function onSubmit(data: FormData) {
    setLoading(true)
    setError('')

    const { start, end } = getPeriodDates(data.period)

    const { error: err } = await (supabase.from('budgets') as any).insert({
      user_id:      userId,
      category:     data.category,
      limit_amount: data.limit_amount,
      currency:     data.currency,
      period:       data.period,
      start_date:   start,
      end_date:     end,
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

      {/* Amount + currency */}
      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Spending limit"
          type="number"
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

      {/* Period */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-dark-700">Period</label>
        <div className="flex rounded-xl border border-dark-100 p-1 gap-1">
          {(['monthly', 'weekly'] as const).map(p => (
            <button
              key={p}
              type="button"
              onClick={() => setValue('period', p)}
              className={cn(
                'flex-1 py-2 rounded-lg text-sm font-semibold transition-all capitalize',
                selectedPeriod === p
                  ? 'bg-peach-500 text-white'
                  : 'text-dark-400 hover:text-dark-600'
              )}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel} className="flex-1">
          Cancel
        </Button>
        <Button type="submit" loading={loading} className="flex-1">
          Create budget
        </Button>
      </div>
    </form>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function BudgetsPage() {
  const { user } = useAuth()

  const [budgets,      setBudgets]      = useState<Budget[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading,      setLoading]      = useState(true)
  const [modalOpen,    setModalOpen]    = useState(false)
  const [error,        setError]        = useState('')

  useEffect(() => {
    if (user) fetchData()
  }, [user])

  async function fetchData() {
    setLoading(true)

    const { data: bud } = await supabase
      .from('budgets')
      .select('*')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: false })

    const { data: txs } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user!.id)
      .eq('type', 'expense')

    setBudgets((bud ?? []) as Budget[])
    setTransactions((txs ?? []) as Transaction[])
    setLoading(false)
  }

  async function handleDelete(budgetId: string) {
    const { error: err } = await supabase
      .from('budgets')
      .delete()
      .eq('id', budgetId)
      .eq('user_id', user!.id)

    if (err) {
      setError(err.message)
      return
    }

    setBudgets(prev => prev.filter(b => b.id !== budgetId))
  }

  function getSpent(budget: Budget): number {
    return transactions
      .filter(tx =>
        tx.category === budget.category &&
        tx.account_currency === budget.currency &&
        tx.date >= budget.start_date &&
        tx.date <= budget.end_date
      )
      .reduce((sum, tx) => sum + parseFloat(tx.account_amount), 0)
  }

  const overBudget  = budgets.filter(b => getSpent(b) > parseFloat(b.limit_amount))
  const onTrack     = budgets.filter(b => getSpent(b) <= parseFloat(b.limit_amount))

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
          <h2 className="text-2xl font-bold text-dark-800">Budgets</h2>
          <p className="text-dark-400 text-sm mt-0.5">
            {budgets.length} budget{budgets.length !== 1 ? 's' : ''}
            {overBudget.length > 0 && (
              <span className="text-danger-500 ml-2">
                · {overBudget.length} over limit
              </span>
            )}
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="w-4 h-4" /> Add budget
        </Button>
      </div>

      {error && (
        <Alert type="error" message={error} onClose={() => setError('')} />
      )}

      {/* Over budget alert */}
      {overBudget.length > 0 && (
        <Alert
          type="warning"
          message={`You have exceeded the limit on ${overBudget.length} budget${overBudget.length !== 1 ? 's' : ''}: ${overBudget.map(b => b.category).join(', ')}`}
        />
      )}

      {/* Budget grid */}
      {budgets.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {budgets.map(b => (
            <BudgetCard
              key={b.id}
              budget={b}
              spent={getSpent(b)}
              onDelete={handleDelete}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <div className="w-16 h-16 rounded-2xl bg-cream-200 flex items-center justify-center mx-auto mb-4">
            <PieChart className="w-8 h-8 text-dark-300" />
          </div>
          <h3 className="text-lg font-bold text-dark-700 mb-1">No budgets yet</h3>
          <p className="text-dark-400 text-sm mb-4">
            Set spending limits to stay on track
          </p>
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" /> Create your first budget
          </Button>
        </div>
      )}

      {/* Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create budget"
      >
        <AddBudgetForm
          userId={user!.id}
          onSuccess={() => { setModalOpen(false); fetchData() }}
          onCancel={() => setModalOpen(false)}
        />
      </Modal>

    </div>
  )
}

import { useEffect, useState } from 'react'
import { Plus, Target, Trash2, CheckCircle, Calendar } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { formatCurrency, formatDate, cn } from '@/lib/utils'
import { SUPPORTED_CURRENCIES } from '@/lib/constants'
import type { SavingsGoal } from '@/types'
import Button from '@/components/ui/Button'
import Input  from '@/components/ui/Input'
import Modal  from '@/components/ui/Modal'
import Alert  from '@/components/ui/Alert'

// ── Form schema ───────────────────────────────────────────────────────────────

const goalSchema = z.object({
  name:          z.string().min(1, 'Enter a goal name'),
  target_amount: z.string().min(1, 'Enter a target amount').refine(
    v => !isNaN(parseFloat(v)) && parseFloat(v) > 0,
    'Amount must be greater than zero'
  ),
  currency:    z.string().min(1, 'Select a currency'),
  target_date: z.string().optional(),
  color:       z.string().optional(),
})

const contributeSchema = z.object({
  amount: z.string().min(1, 'Enter an amount').refine(
    v => !isNaN(parseFloat(v)) && parseFloat(v) > 0,
    'Amount must be greater than zero'
  ),
})

type GoalFormData       = z.infer<typeof goalSchema>
type ContributeFormData = z.infer<typeof contributeSchema>

// ── Constants ─────────────────────────────────────────────────────────────────

const GOAL_COLORS = [
  '#F97316', '#22C55E', '#3B82F6',
  '#A78BFA', '#F472B6', '#14B8A6',
  '#EAB308', '#EC4899', '#FB923C',
]

const GOAL_ICONS = ['🎯', '🏠', '✈️', '🚗', '📱', '💍', '🎓', '💰', '🏖️', '🏥']

// ── Progress ring ─────────────────────────────────────────────────────────────

function ProgressRing({
  pct,
  color,
  size = 80,
}: {
  pct:   number
  color: string
  size?: number
}) {
  const radius      = (size - 10) / 2
  const circumference = 2 * Math.PI * radius
  const offset      = circumference - (Math.min(pct, 100) / 100) * circumference

  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="#F5F5F5"
        strokeWidth={8}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={8}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.5s ease' }}
      />
    </svg>
  )
}

// ── Goal card ─────────────────────────────────────────────────────────────────

interface GoalCardProps {
  goal:        SavingsGoal
  onDelete:    (id: string) => void
  onContribute:(goal: SavingsGoal) => void
}

function GoalCard({ goal, onDelete, onContribute }: GoalCardProps) {
  const target  = parseFloat(goal.target_amount)
  const current = parseFloat(goal.current_amount)
  const pct     = target > 0 ? Math.min((current / target) * 100, 100) : 0
  const color   = goal.color ?? '#F97316'

  return (
    <div className="bg-white rounded-2xl p-5 shadow-card hover:shadow-card-md transition-shadow">

      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
            style={{ backgroundColor: color + '20' }}
          >
            {goal.icon ?? '🎯'}
          </div>
          <div>
            <p className="text-sm font-bold text-dark-800">{goal.name}</p>
            {goal.target_date && (
              <div className="flex items-center gap-1 mt-0.5">
                <Calendar className="w-3 h-3 text-dark-400" />
                <p className="text-xs text-dark-400">
                  {formatDate(goal.target_date, 'medium')}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          {goal.is_complete && (
            <CheckCircle className="w-4 h-4 text-success-500" />
          )}
          <button
            onClick={() => onDelete(goal.id)}
            className="p-1.5 rounded-lg text-dark-300 hover:text-danger-500 hover:bg-danger-50 transition-all"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-4 mb-4">
        <div className="relative shrink-0">
          <ProgressRing pct={pct} color={color} size={72} />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xs font-bold text-dark-700">
              {Math.round(pct)}%
            </span>
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-dark-400 mb-0.5">Saved</p>
          <p className="text-lg font-bold text-dark-800">
            {formatCurrency(current, goal.currency)}
          </p>
          <p className="text-xs text-dark-400">
            of {formatCurrency(target, goal.currency)}
          </p>
        </div>
      </div>

      {/* Remaining */}
      <div className="bg-cream-100 rounded-xl px-3 py-2 mb-4">
        <p className="text-xs text-dark-500">
          {goal.is_complete
            ? '🎉 Goal achieved!'
            : `${formatCurrency(target - current, goal.currency)} remaining`
          }
        </p>
      </div>

      {/* Contribute button */}
      {!goal.is_complete && (
        <Button
          onClick={() => onContribute(goal)}
          variant="secondary"
          size="sm"
          fullWidth
        >
          <Plus className="w-3.5 h-3.5" />
          Add contribution
        </Button>
      )}
    </div>
  )
}

// ── Add goal form ─────────────────────────────────────────────────────────────

interface AddGoalFormProps {
  userId:    string
  onSuccess: () => void
  onCancel:  () => void
}

function AddGoalForm({ userId, onSuccess, onCancel }: AddGoalFormProps) {
  const [loading,       setLoading]       = useState(false)
  const [error,         setError]         = useState('')
  const [selectedColor, setSelectedColor] = useState(GOAL_COLORS[0])
  const [selectedIcon,  setSelectedIcon]  = useState(GOAL_ICONS[0])

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<GoalFormData>({
    resolver: zodResolver(goalSchema),
  })

  async function onSubmit(data: GoalFormData) {
    setLoading(true)
    setError('')

    const { error: err } = await (supabase.from('savings_goals') as any).insert({
      user_id:       userId,
      name:          data.name,
      target_amount: data.target_amount,
      current_amount:'0',
      currency:      data.currency,
      target_date:   data.target_date || null,
      color:         selectedColor,
      icon:          selectedIcon,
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
        label="Goal name"
        placeholder="e.g. Emergency Fund"
        error={errors.name?.message}
        {...register('name')}
      />

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Target amount"
          type="number"
          placeholder="0.00"
          error={errors.target_amount?.message}
          {...register('target_amount')}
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

      <Input
        label="Target date (optional)"
        type="date"
        {...register('target_date')}
      />

      {/* Icon picker */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-dark-700">Icon</label>
        <div className="flex flex-wrap gap-2">
          {GOAL_ICONS.map(icon => (
            <button
              key={icon}
              type="button"
              onClick={() => setSelectedIcon(icon)}
              className={cn(
                'w-9 h-9 rounded-xl text-lg flex items-center justify-center transition-all',
                selectedIcon === icon
                  ? 'bg-peach-100 ring-2 ring-peach-500'
                  : 'bg-cream-100 hover:bg-cream-200'
              )}
            >
              {icon}
            </button>
          ))}
        </div>
      </div>

      {/* Color picker */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-dark-700">Colour</label>
        <div className="flex flex-wrap gap-2">
          {GOAL_COLORS.map(color => (
            <button
              key={color}
              type="button"
              onClick={() => setSelectedColor(color)}
              className={cn(
                'w-7 h-7 rounded-full transition-all',
                selectedColor === color && 'ring-2 ring-offset-2 ring-dark-400 scale-110'
              )}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel} className="flex-1">
          Cancel
        </Button>
        <Button type="submit" loading={loading} className="flex-1">
          Create goal
        </Button>
      </div>
    </form>
  )
}

// ── Contribute form ───────────────────────────────────────────────────────────

interface ContributeFormProps {
  goal:      SavingsGoal
  onSuccess: () => void
  onCancel:  () => void
}

function ContributeForm({ goal, onSuccess, onCancel }: ContributeFormProps) {
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContributeFormData>({
    resolver: zodResolver(contributeSchema),
  })

  async function onSubmit(data: ContributeFormData) {
    setLoading(true)
    setError('')

    const current    = parseFloat(goal.current_amount)
    const target     = parseFloat(goal.target_amount)
    const addAmount  = parseFloat(data.amount)
    const newAmount  = current + addAmount
    const isComplete = newAmount >= target

    const { error: err } = await (supabase.from('savings_goals') as any)
      .update({
        current_amount: String(newAmount),
        is_complete:    isComplete,
        updated_at:     new Date().toISOString(),
      })
      .eq('id', goal.id)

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

      <div className="bg-cream-100 rounded-xl p-4">
        <p className="text-sm font-semibold text-dark-700">{goal.name}</p>
        <p className="text-xs text-dark-400 mt-1">
          {formatCurrency(parseFloat(goal.current_amount), goal.currency)} saved
          of {formatCurrency(parseFloat(goal.target_amount), goal.currency)}
        </p>
      </div>

      <Input
        label={`Amount to add (${goal.currency})`}
        type="number"
        placeholder="0.00"
        error={errors.amount?.message}
        {...register('amount')}
      />

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel} className="flex-1">
          Cancel
        </Button>
        <Button type="submit" loading={loading} className="flex-1">
          Add contribution
        </Button>
      </div>
    </form>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function GoalsPage() {
  const { user } = useAuth()

  const [goals,         setGoals]         = useState<SavingsGoal[]>([])
  const [loading,       setLoading]       = useState(true)
  const [addModalOpen,  setAddModalOpen]  = useState(false)
  const [contribGoal,   setContribGoal]   = useState<SavingsGoal | null>(null)
  const [error,         setError]         = useState('')

  useEffect(() => {
    if (user) fetchData()
  }, [user])

  async function fetchData() {
    setLoading(true)

    const { data } = await supabase
      .from('savings_goals')
      .select('*')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: false })

    setGoals((data ?? []) as SavingsGoal[])
    setLoading(false)
  }

  async function handleDelete(goalId: string) {
    const { error: err } = await supabase
      .from('savings_goals')
      .delete()
      .eq('id', goalId)
      .eq('user_id', user!.id)

    if (err) {
      setError(err.message)
      return
    }

    setGoals(prev => prev.filter(g => g.id !== goalId))
  }

  const activeGoals   = goals.filter(g => !g.is_complete)
  const completedGoals = goals.filter(g =>  g.is_complete)

  const totalSaved = goals.reduce(
    (sum, g) => sum + parseFloat(g.current_amount), 0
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
          <h2 className="text-2xl font-bold text-dark-800">Savings Goals</h2>
          <p className="text-dark-400 text-sm mt-0.5">
            {activeGoals.length} active · {completedGoals.length} completed
          </p>
        </div>
        <Button onClick={() => setAddModalOpen(true)}>
          <Plus className="w-4 h-4" /> Add goal
        </Button>
      </div>

      {error && (
        <Alert type="error" message={error} onClose={() => setError('')} />
      )}

      {/* Summary */}
      {goals.length > 0 && (
        <div className="bg-gradient-dark rounded-2xl p-6 text-white">
          <p className="text-dark-300 text-sm font-medium mb-1">Total saved across all goals</p>
          <p className="text-3xl font-bold">
            {formatCurrency(totalSaved, 'NGN', { compact: false })}
          </p>
          <p className="text-dark-400 text-xs mt-1">
            {completedGoals.length} goal{completedGoals.length !== 1 ? 's' : ''} completed
          </p>
        </div>
      )}

      {/* Active goals */}
      {activeGoals.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-dark-500 mb-3">In progress</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeGoals.map(g => (
              <GoalCard
                key={g.id}
                goal={g}
                onDelete={handleDelete}
                onContribute={setContribGoal}
              />
            ))}
          </div>
        </div>
      )}

      {/* Completed goals */}
      {completedGoals.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-dark-500 mb-3">Completed 🎉</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 opacity-75">
            {completedGoals.map(g => (
              <GoalCard
                key={g.id}
                goal={g}
                onDelete={handleDelete}
                onContribute={setContribGoal}
              />
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {goals.length === 0 && (
        <div className="text-center py-16">
          <div className="w-16 h-16 rounded-2xl bg-cream-200 flex items-center justify-center mx-auto mb-4">
            <Target className="w-8 h-8 text-dark-300" />
          </div>
          <h3 className="text-lg font-bold text-dark-700 mb-1">No savings goals yet</h3>
          <p className="text-dark-400 text-sm mb-4">
            Set a target and track your progress
          </p>
          <Button onClick={() => setAddModalOpen(true)}>
            <Plus className="w-4 h-4" /> Create your first goal
          </Button>
        </div>
      )}

      {/* Add goal modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Create savings goal"
        size="lg"
      >
        <AddGoalForm
          userId={user!.id}
          onSuccess={() => { setAddModalOpen(false); fetchData() }}
          onCancel={() => setAddModalOpen(false)}
        />
      </Modal>

      {/* Contribute modal */}
      <Modal
        open={!!contribGoal}
        onClose={() => setContribGoal(null)}
        title="Add contribution"
      >
        {contribGoal && (
          <ContributeForm
            goal={contribGoal}
            onSuccess={() => { setContribGoal(null); fetchData() }}
            onCancel={() => setContribGoal(null)}
          />
        )}
      </Modal>

    </div>
  )
}

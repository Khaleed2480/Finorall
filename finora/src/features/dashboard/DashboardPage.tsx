import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  TrendingUp, TrendingDown, Wallet,
  ArrowRight, Plus
} from 'lucide-react'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { formatCurrency, formatDate } from '@/lib/utils'
import { getAccountBalances } from '@/lib/finance'
import DailyLimitCard from './DailyLimitCard'
import type { Account, Transaction, Transfer } from '@/types'

// ── Helpers ───────────────────────────────────────────────────────────────────

function getMonthRange() {
  const now   = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), 1)
  const end   = new Date(now.getFullYear(), now.getMonth() + 1, 0)
  return {
    start: start.toISOString().split('T')[0],
    end:   end.toISOString().split('T')[0],
  }
}

function getLast6Months() {
  const months = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date()
    d.setMonth(d.getMonth() - i)
    months.push({
      label: d.toLocaleString('default', { month: 'short' }),
      year:  d.getFullYear(),
      month: d.getMonth(),
    })
  }
  return months
}

// ── Stat card ─────────────────────────────────────────────────────────────────

function StatCard({
  label,
  amount,
  currency,
  trend,
  trendLabel,
  icon: Icon,
  color,
}: {
  label:      string
  amount:     number
  currency:   string
  trend?:     'up' | 'down' | 'neutral'
  trendLabel?: string
  icon:       React.ElementType
  color:      string
}) {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-card">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
        {trend && trendLabel && (
          <div className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full ${
            trend === 'up'
              ? 'bg-success-50 text-success-600'
              : trend === 'down'
              ? 'bg-danger-50 text-danger-600'
              : 'bg-dark-50 text-dark-500'
          }`}>
            {trend === 'up'
              ? <TrendingUp className="w-3 h-3" />
              : trend === 'down'
              ? <TrendingDown className="w-3 h-3" />
              : null
            }
            {trendLabel}
          </div>
        )}
      </div>
      <p className="text-dark-400 text-xs font-medium mb-1">{label}</p>
      <p className="text-2xl font-bold text-dark-800">
        {formatCurrency(amount, currency, { compact: true })}
      </p>
    </div>
  )
}

// ── Account card ──────────────────────────────────────────────────────────────

function AccountCard({
  account,
  balance,
}: {
  account: Account
  balance: number
}) {
  const typeColors: Record<string, string> = {
    bank:         'bg-peach-50  text-peach-600',
    cash:         'bg-success-50 text-success-600',
    mobile_money: 'bg-warning-50 text-warning-600',
    investment:   'bg-cream-200  text-dark-600',
    credit:       'bg-danger-50  text-danger-600',
  }

  const typeLabels: Record<string, string> = {
    bank:         'Bank',
    cash:         'Cash',
    mobile_money: 'Mobile Money',
    investment:   'Investment',
    credit:       'Credit',
  }

  return (
    <div className="bg-white rounded-2xl p-4 shadow-card flex items-center gap-4">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${typeColors[account.type]}`}>
        <Wallet className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-dark-800 truncate">{account.name}</p>
        <p className="text-xs text-dark-400">{typeLabels[account.type]}</p>
      </div>
      <div className="text-right shrink-0">
        <p className={`text-sm font-bold ${balance < 0 ? 'text-danger-600' : 'text-dark-800'}`}>
          {formatCurrency(balance, account.currency, { compact: true })}
        </p>
        <p className="text-xs text-dark-400">{account.currency}</p>
      </div>
    </div>
  )
}

// ── Transaction item ──────────────────────────────────────────────────────────

function TransactionItem({ tx }: { tx: Transaction }) {
  return (
    <div className="flex items-center gap-3 py-3 border-b border-dark-50 last:border-0">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
        tx.type === 'income'
          ? 'bg-success-50 text-success-600'
          : 'bg-danger-50 text-danger-600'
      }`}>
        {tx.type === 'income'
          ? <TrendingUp className="w-4 h-4" />
          : <TrendingDown className="w-4 h-4" />
        }
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-dark-800 truncate">{tx.category}</p>
        <p className="text-xs text-dark-400">{formatDate(tx.date, 'short')}</p>
      </div>
      <p className={`text-sm font-bold shrink-0 ${
        tx.type === 'income' ? 'text-success-600' : 'text-danger-600'
      }`}>
        {tx.type === 'income' ? '+' : '-'}
        {formatCurrency(tx.account_amount, tx.account_currency, { compact: true })}
      </p>
    </div>
  )
}

// ── Pie chart colours ─────────────────────────────────────────────────────────

const PIE_COLORS = [
  '#F97316', '#FB923C', '#FDBA74',
  '#22C55E', '#86EFAC', '#3B82F6',
  '#A78BFA', '#F472B6', '#94A3B8',
]

// ── Main dashboard ────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { user, profile } = useAuth()
  const currency = profile?.default_currency || 'NGN'

  const [accounts,     setAccounts]     = useState<Account[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading,      setLoading]      = useState(true)

  // Calculated totals
  const [netWorth,       setNetWorth]       = useState(0)
  const [monthIncome,    setMonthIncome]    = useState(0)
  const [monthExpenses,  setMonthExpenses]  = useState(0)
  const [balanceMap,     setBalanceMap]     = useState<Record<string, number>>({})
  const [cashflowData,   setCashflowData]   = useState<{ month: string; income: number; expenses: number }[]>([])
  const [categoryData,   setCategoryData]   = useState<{ name: string; value: number }[]>([])

  useEffect(() => {
    if (!user) return
    fetchData()
  }, [user])

  async function fetchData() {
    setLoading(true)

    // Fetch accounts
    const { data: accs } = await supabase
      .from('accounts')
      .select('*')
      .eq('user_id', user!.id)
      .eq('is_archived', false)
      .order('created_at', { ascending: true })

    // Fetch all transactions
    const { data: txs } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user!.id)
      .order('date', { ascending: false })
      .limit(200)

    const accountList    = (accs || []) as Account[]
    const transactionList = (txs  || []) as Transaction[]

    setAccounts(accountList)
    setTransactions(transactionList)

    await calculateBalances(accountList, transactionList)
    calculateMonthTotals(transactionList)
    calculateCashflow(transactionList)
    calculateCategories(transactionList)

    setLoading(false)
  }

  async function calculateBalances(accs: Account[], txs: Transaction[]) {
    const map: Record<string, number> = {}

    // Preferred: the database calculates every balance (all transactions and
    // transfers, not just the latest 200 loaded above).
    try {
      const all = await getAccountBalances()
      for (const acc of accs) {
        map[acc.id] = all[acc.id] ?? parseFloat(acc.opening_balance || '0')
      }
    } catch (e) {
      // Fallback if the database function isn't available yet: calculate here,
      // now including transfers (previously these were ignored on the Dashboard).
      console.error('get_account_balances failed, using fallback', e)
      const { data: tfrs } = await supabase
        .from('transfers')
        .select('*')
        .eq('user_id', user!.id)
      const transferList = (tfrs || []) as Transfer[]

      for (const acc of accs) {
        let balance = parseFloat(acc.opening_balance || '0')

        for (const tx of txs) {
          if (tx.account_id !== acc.id) continue
          const amt = parseFloat(tx.account_amount || '0')
          if (tx.type === 'income')  balance += amt
          if (tx.type === 'expense') balance -= amt
        }
        for (const tf of transferList) {
          if (tf.from_account_id === acc.id) balance -= parseFloat(tf.from_amount || '0')
          if (tf.to_account_id   === acc.id) balance += parseFloat(tf.to_amount   || '0')
        }

        map[acc.id] = balance
      }
    }

    setBalanceMap(map)

    // Net worth = sum of all balances (credit accounts are negative)
    const total = Object.values(map).reduce((sum, b) => sum + b, 0)
    setNetWorth(total)
  }

  function calculateMonthTotals(txs: Transaction[]) {
    const { start, end } = getMonthRange()
    let income   = 0
    let expenses = 0

    for (const tx of txs) {
      if (tx.date < start || tx.date > end) continue
      const amt = parseFloat(tx.account_amount || '0')
      if (tx.type === 'income')  income   += amt
      if (tx.type === 'expense') expenses += amt
    }

    setMonthIncome(income)
    setMonthExpenses(expenses)
  }

  function calculateCashflow(txs: Transaction[]) {
    const months = getLast6Months()
    const data = months.map(m => {
      let income   = 0
      let expenses = 0

      for (const tx of txs) {
        const d = new Date(tx.date)
        if (d.getFullYear() !== m.year || d.getMonth() !== m.month) continue
        const amt = parseFloat(tx.account_amount || '0')
        if (tx.type === 'income')  income   += amt
        if (tx.type === 'expense') expenses += amt
      }

      return { month: m.label, income, expenses }
    })

    setCashflowData(data)
  }

  function calculateCategories(txs: Transaction[]) {
    const { start, end } = getMonthRange()
    const map: Record<string, number> = {}

    for (const tx of txs) {
      if (tx.type !== 'expense') continue
      if (tx.date < start || tx.date > end) continue
      const amt = parseFloat(tx.account_amount || '0')
      map[tx.category] = (map[tx.category] || 0) + amt
    }

    const sorted = Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, value]) => ({ name, value }))

    setCategoryData(sorted)
  }

  const recentTransactions = transactions.slice(0, 5)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-peach-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-dark-400 text-sm">Loading your finances...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Welcome */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-dark-800">
            Hello, {profile?.full_name?.split(' ')[0] || 'there'} 👋
          </h2>
          <p className="text-dark-400 text-sm mt-0.5">
            Here is your financial overview
          </p>
        </div>
        <Link
          to="/transactions"
          className="hidden sm:flex items-center gap-2 bg-gradient-brand text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-glow hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" />
          Add transaction
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Net Worth"
          amount={netWorth}
          currency={currency}
          icon={Wallet}
          color="bg-peach-100 text-peach-600"
        />
        <StatCard
          label="Income this month"
          amount={monthIncome}
          currency={currency}
          trend="up"
          trendLabel="This month"
          icon={TrendingUp}
          color="bg-success-100 text-success-600"
        />
        <StatCard
          label="Expenses this month"
          amount={monthExpenses}
          currency={currency}
          trend="down"
          trendLabel="This month"
          icon={TrendingDown}
          color="bg-danger-100 text-danger-600"
        />
      </div> 

      {/* Daily spending limit */}
      <DailyLimitCard />

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Cashflow chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 shadow-card">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-bold text-dark-800">Cash Flow</h3>
              <p className="text-xs text-dark-400">Last 6 months</p>
            </div>
          </div>

          {cashflowData.some(d => d.income > 0 || d.expenses > 0) ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={cashflowData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#22C55E" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#22C55E" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#F97316" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#F97316" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F5F5F5" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#9E9E9E' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9E9E9E' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }}
                  formatter={(value) => [formatCurrency(Number(value ?? 0), currency, { compact: true }), '']}

                />
                <Area type="monotone" dataKey="income"   stroke="#22C55E" strokeWidth={2} fill="url(#incomeGrad)"  name="Income" />
                <Area type="monotone" dataKey="expenses" stroke="#F97316" strokeWidth={2} fill="url(#expenseGrad)" name="Expenses" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center">
              <p className="text-dark-300 text-sm">No transaction data yet</p>
            </div>
          )}

          <div className="flex items-center gap-4 mt-3">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-success-500" />
              <span className="text-xs text-dark-400">Income</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-peach-500" />
              <span className="text-xs text-dark-400">Expenses</span>
            </div>
          </div>
        </div>

        {/* Spending by category */}
        <div className="bg-white rounded-2xl p-5 shadow-card">
          <h3 className="text-base font-bold text-dark-800 mb-1">Spending</h3>
          <p className="text-xs text-dark-400 mb-4">By category this month</p>

          {categoryData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }}
                    formatter={(value) => [formatCurrency(Number(value ?? 0), currency, { compact: true }), '']}

                  />
                </PieChart>
              </ResponsiveContainer>

              <div className="space-y-2 mt-2">
                {categoryData.map((item, i) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                      />
                      <span className="text-xs text-dark-600 truncate max-w-[100px]">{item.name}</span>
                    </div>
                    <span className="text-xs font-semibold text-dark-800">
                      {formatCurrency(item.value, currency, { compact: true })}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-48 flex items-center justify-center">
              <p className="text-dark-300 text-sm">No expenses yet</p>
            </div>
          )}
        </div>
      </div>

      {/* Accounts + Recent transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Accounts */}
        <div className="bg-white rounded-2xl p-5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-dark-800">My Accounts</h3>
            <Link
              to="/accounts"
              className="flex items-center gap-1 text-xs text-peach-600 font-semibold hover:text-peach-700 transition-colors"
            >
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {accounts.length > 0 ? (
            <div className="space-y-3">
              {accounts.slice(0, 4).map(acc => (
                <AccountCard
                  key={acc.id}
                  account={acc}
                  balance={balanceMap[acc.id] ?? parseFloat(acc.opening_balance || '0')}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Wallet className="w-8 h-8 text-dark-200 mx-auto mb-2" />
              <p className="text-dark-300 text-sm">No accounts yet</p>
              <Link
                to="/accounts"
                className="text-peach-500 text-sm font-semibold hover:text-peach-600 mt-1 inline-block"
              >
                Add an account
              </Link>
            </div>
          )}
        </div>

        {/* Recent transactions */}
        <div className="bg-white rounded-2xl p-5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-dark-800">Recent Transactions</h3>
            <Link
              to="/transactions"
              className="flex items-center gap-1 text-xs text-peach-600 font-semibold hover:text-peach-700 transition-colors"
            >
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {recentTransactions.length > 0 ? (
            <div>
              {recentTransactions.map(tx => (
                <TransactionItem key={tx.id} tx={tx} />
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <TrendingUp className="w-8 h-8 text-dark-200 mx-auto mb-2" />
              <p className="text-dark-300 text-sm">No transactions yet</p>
              <Link
                to="/transactions"
                className="text-peach-500 text-sm font-semibold hover:text-peach-600 mt-1 inline-block"
              >
                Add a transaction
              </Link>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
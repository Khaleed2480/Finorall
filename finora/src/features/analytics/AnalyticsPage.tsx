import { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line
} from 'recharts'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { formatCurrency } from '@/lib/utils'
import type { Transaction } from '@/types'

// ── Constants ─────────────────────────────────────────────────────────────────

const PIE_COLORS = [
  '#F97316','#FB923C','#FDBA74',
  '#22C55E','#86EFAC','#3B82F6',
  '#A78BFA','#F472B6','#94A3B8',
]

// ── Helpers ───────────────────────────────────────────────────────────────────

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

export default function AnalyticsPage() {
  const { user, profile } = useAuth()
  const currency = profile?.default_currency ?? 'NGN'

  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading,      setLoading]      = useState(true)

  useEffect(() => {
    if (user) fetchData()
  }, [user])

  async function fetchData() {
    setLoading(true)
    const { data } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user!.id)
      .order('date', { ascending: false })

    setTransactions((data ?? []) as Transaction[])
    setLoading(false)
  }

  // Monthly cashflow
  const months = getLast6Months()
  const cashflow = months.map(m => {
    let income = 0, expenses = 0
    for (const tx of transactions) {
      const d = new Date(tx.date)
      if (d.getFullYear() !== m.year || d.getMonth() !== m.month) continue
      const amt = parseFloat(tx.account_amount)
      if (tx.type === 'income')  income   += amt
      if (tx.type === 'expense') expenses += amt
    }
    return { month: m.label, income, expenses, net: income - expenses }
  })

  // Category breakdown (expenses only, all time)
  const categoryMap: Record<string, number> = {}
  for (const tx of transactions) {
    if (tx.type !== 'expense') continue
    const amt = parseFloat(tx.account_amount)
    categoryMap[tx.category] = (categoryMap[tx.category] ?? 0) + amt
  }
  const categoryData = Object.entries(categoryMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, value]) => ({ name, value }))

  // Daily spending this month
  const now       = new Date()
  const monthStr  = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const dailyMap: Record<string, number> = {}
  for (const tx of transactions) {
    if (!tx.date.startsWith(monthStr)) continue
    if (tx.type !== 'expense') continue
    dailyMap[tx.date] = (dailyMap[tx.date] ?? 0) + parseFloat(tx.account_amount)
  }
  const dailyData = Object.entries(dailyMap)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, amount]) => ({
      day:    date.split('-')[2],
      amount,
    }))

  // Totals
  const totalIncome   = transactions.filter(t => t.type === 'income')
    .reduce((s, t) => s + parseFloat(t.account_amount), 0)
  const totalExpenses = transactions.filter(t => t.type === 'expense')
    .reduce((s, t) => s + parseFloat(t.account_amount), 0)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-peach-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">

      <div>
        <h2 className="text-2xl font-bold text-dark-800">Analytics</h2>
        <p className="text-dark-400 text-sm mt-0.5">Your financial patterns at a glance</p>
      </div>

      {/* Summary row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Total Income',   value: totalIncome,             color: 'text-success-600' },
          { label: 'Total Expenses', value: totalExpenses,           color: 'text-danger-600'  },
          { label: 'Net Savings',    value: totalIncome - totalExpenses, color: totalIncome - totalExpenses >= 0 ? 'text-success-600' : 'text-danger-600' },
        ].map(item => (
          <div key={item.label} className="bg-white rounded-2xl p-5 shadow-card">
            <p className="text-xs text-dark-400 font-medium mb-1">{item.label}</p>
            <p className={`text-2xl font-bold ${item.color}`}>
              {formatCurrency(item.value, currency, { compact: true })}
            </p>
          </div>
        ))}
      </div>

      {/* Monthly cashflow bar chart */}
      <div className="bg-white rounded-2xl p-5 shadow-card">
        <h3 className="text-base font-bold text-dark-800 mb-1">Monthly Cash Flow</h3>
        <p className="text-xs text-dark-400 mb-5">Income vs expenses over 6 months</p>
        {cashflow.some(d => d.income > 0 || d.expenses > 0) ? (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={cashflow} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F5F5F5" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#9E9E9E' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#9E9E9E' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }}
                formatter={(v) => [formatCurrency(Number(v ?? 0), currency, { compact: true }), '']}
              />
              <Bar dataKey="income"   fill="#22C55E" radius={[4,4,0,0]} name="Income"   />
              <Bar dataKey="expenses" fill="#F97316" radius={[4,4,0,0]} name="Expenses" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-48 flex items-center justify-center">
            <p className="text-dark-300 text-sm">No data yet</p>
          </div>
        )}
      </div>

      {/* Category + daily spending */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Category pie */}
        <div className="bg-white rounded-2xl p-5 shadow-card">
          <h3 className="text-base font-bold text-dark-800 mb-1">Spending by Category</h3>
          <p className="text-xs text-dark-400 mb-4">All time</p>
          {categoryData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%" cy="50%"
                    innerRadius={50} outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }}
                    formatter={(v) => [formatCurrency(Number(v ?? 0), currency, { compact: true }), '']}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-2">
                {categoryData.map((item, i) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                      <span className="text-xs text-dark-600">{item.name}</span>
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

        {/* Daily spending line chart */}
        <div className="bg-white rounded-2xl p-5 shadow-card">
          <h3 className="text-base font-bold text-dark-800 mb-1">Daily Spending</h3>
          <p className="text-xs text-dark-400 mb-4">This month</p>
          {dailyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={dailyData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F5F5F5" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#9E9E9E' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9E9E9E' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }}
                  formatter={(v) => [formatCurrency(Number(v ?? 0), currency, { compact: true }), '']}
                />
                <Line type="monotone" dataKey="amount" stroke="#F97316" strokeWidth={2} dot={{ fill: '#F97316', r: 3 }} name="Spent" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center">
              <p className="text-dark-300 text-sm">No expenses this month</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

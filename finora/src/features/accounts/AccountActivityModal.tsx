import { useEffect, useState } from 'react'
import { TrendingUp, TrendingDown, ArrowLeftRight } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { formatCurrency, formatDate, cn } from '@/lib/utils'
import type { Account, Transaction, Transfer } from '@/types'
import Modal from '@/components/ui/Modal'
import Alert from '@/components/ui/Alert'

type ActivityKind = 'income' | 'expense' | 'transfer_in' | 'transfer_out'

interface ActivityItem {
  id:        string
  kind:      ActivityKind
  title:     string
  subtitle:  string
  amount:    number
  date:      string
  createdAt: string
}

const LIMIT = 50

interface Props {
  open:     boolean
  account:  Account | null
  accounts: Account[]
  onClose:  () => void
}

export default function AccountActivityModal({ open, account, accounts, onClose }: Props) {
  const { user } = useAuth()
  const [items,   setItems]   = useState<ActivityItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')

  useEffect(() => {
    if (!open || !account || !user) return
    let cancelled = false

    async function load() {
      setLoading(true)
      setError('')
      setItems([])

      const accId = account!.id
      const [txRes, trRes] = await Promise.all([
        supabase
          .from('transactions')
          .select('*')
          .eq('user_id', user!.id)
          .eq('account_id', accId)
          .order('date', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(LIMIT),
        supabase
          .from('transfers')
          .select('*')
          .eq('user_id', user!.id)
          .or(`from_account_id.eq.${accId},to_account_id.eq.${accId}`)
          .order('date', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(LIMIT),
      ])

      if (cancelled) return

      if (txRes.error || trRes.error) {
        setError(txRes.error?.message ?? trRes.error?.message ?? 'Could not load activity')
        setLoading(false)
        return
      }

      const nameOf = (id: string) => accounts.find(a => a.id === id)?.name ?? 'another account'

      const txItems: ActivityItem[] = ((txRes.data ?? []) as Transaction[]).map(tx => ({
        id:        `tx-${tx.id}`,
        kind:      tx.type,
        title:     tx.category,
        subtitle:  tx.note ?? '',
        amount:    parseFloat(tx.account_amount),
        date:      tx.date,
        createdAt: tx.created_at,
      }))

      const trItems: ActivityItem[] = ((trRes.data ?? []) as Transfer[]).map(tf => {
        const isOut = tf.from_account_id === accId
        return {
          id:        `tf-${tf.id}`,
          kind:      isOut ? 'transfer_out' : 'transfer_in',
          title:     isOut
            ? `Transfer to ${nameOf(tf.to_account_id)}`
            : `Transfer from ${nameOf(tf.from_account_id)}`,
          subtitle:  tf.note ?? '',
          amount:    parseFloat(isOut ? tf.from_amount : tf.to_amount),
          date:      tf.date,
          createdAt: tf.created_at,
        }
      })

      const merged = [...txItems, ...trItems]
        .sort((a, b) =>
          a.date === b.date
            ? b.createdAt.localeCompare(a.createdAt)
            : b.date.localeCompare(a.date))
        .slice(0, LIMIT)

      setItems(merged)
      setLoading(false)
    }

    load()
    return () => { cancelled = true }
  }, [open, account?.id, user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={account ? `${account.name} activity` : 'Account activity'}
      size="lg"
    >
      {error && <Alert type="error" message={error} />}

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-7 h-7 border-2 border-peach-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : items.length === 0 && !error ? (
        <div className="text-center py-10">
          <div className="w-14 h-14 rounded-2xl bg-cream-200 flex items-center justify-center mx-auto mb-3">
            <ArrowLeftRight className="w-7 h-7 text-dark-300" />
          </div>
          <p className="text-sm font-semibold text-dark-700">No activity yet</p>
          <p className="text-xs text-dark-400 mt-1">
            Income, expenses and transfers for this account will appear here.
          </p>
        </div>
      ) : (
        <div className="animate-fade-in">
          <div className="max-h-[55vh] overflow-y-auto -mx-1 px-1">
            {items.map(item => {
              const positive = item.kind === 'income' || item.kind === 'transfer_in'
              const Icon =
                item.kind === 'income'  ? TrendingUp :
                item.kind === 'expense' ? TrendingDown :
                                          ArrowLeftRight
              return (
                <div
                  key={item.id}
                  className="flex items-center gap-3 py-3 border-b border-dark-50 last:border-0"
                >
                  <div className={cn(
                    'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
                    item.kind === 'income'  ? 'bg-success-50' :
                    item.kind === 'expense' ? 'bg-danger-50'  : 'bg-peach-50'
                  )}>
                    <Icon className={cn(
                      'w-4 h-4',
                      item.kind === 'income'  ? 'text-success-600' :
                      item.kind === 'expense' ? 'text-danger-600'  : 'text-peach-500'
                    )} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-dark-800 truncate">{item.title}</p>
                    <p className="text-xs text-dark-400 truncate">
                      {formatDate(item.date, 'medium')}
                      {item.subtitle ? ` · ${item.subtitle}` : ''}
                    </p>
                  </div>

                  <p className={cn(
                    'text-sm font-bold shrink-0',
                    positive ? 'text-success-600' : 'text-danger-600'
                  )}>
                    {positive ? '+' : '−'}
                    {formatCurrency(item.amount, account?.currency ?? '')}
                  </p>
                </div>
              )
            })}
          </div>
          {items.length >= LIMIT && (
            <p className="text-xs text-dark-400 text-center pt-3">
              Showing the latest {LIMIT} entries
            </p>
          )}
        </div>
      )}
    </Modal>
  )
}
import { useEffect, useState } from 'react'
import { Bell, CheckCheck, Trash2, AlertCircle, Target, PieChart, Zap } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { formatRelativeTime, cn } from '@/lib/utils'
import type { Notification } from '@/types'
import Button from '@/components/ui/Button'
import Alert  from '@/components/ui/Alert'

const TYPE_CONFIG = {
  budget_alert:      { icon: PieChart,      color: 'text-warning-500', bg: 'bg-warning-50' },
  bill_reminder:     { icon: Bell,          color: 'text-peach-500',   bg: 'bg-peach-50'   },
  goal_milestone:    { icon: Target,        color: 'text-success-500', bg: 'bg-success-50' },
  daily_limit_alert: { icon: Zap,           color: 'text-danger-500',  bg: 'bg-danger-50'  },
}

export default function NotificationsPage() {
  const { user } = useAuth()

  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading,       setLoading]       = useState(true)
  const [error,         setError]         = useState('')

  useEffect(() => {
    if (user) fetchData()
  }, [user])

  async function fetchData() {
    setLoading(true)
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: false })

    setNotifications((data ?? []) as Notification[])
    setLoading(false)
  }

  async function markAllRead() {
    const { error: err } = await (supabase.from('notifications') as any)
      .update({ is_read: true })
      .eq('user_id', user!.id)
      .eq('is_read', false)

    if (err) { setError(err.message); return }
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
  }

  async function deleteNotification(id: string) {
    const { error: err } = await supabase
      .from('notifications')
      .delete()
      .eq('id', id)
      .eq('user_id', user!.id)

    if (err) { setError(err.message); return }
    setNotifications(prev => prev.filter(n => n.id !== id))
  }

  async function markRead(id: string) {
    await (supabase.from('notifications') as any)
      .update({ is_read: true })
      .eq('id', id)
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
  }

  const unread = notifications.filter(n => !n.is_read).length

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-peach-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-dark-800">Notifications</h2>
          <p className="text-dark-400 text-sm mt-0.5">
            {unread > 0 ? `${unread} unread` : 'All caught up'}
          </p>
        </div>
        {unread > 0 && (
          <Button variant="secondary" size="sm" onClick={markAllRead}>
            <CheckCheck className="w-4 h-4" />
            Mark all read
          </Button>
        )}
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError('')} />}

      {notifications.length > 0 ? (
        <div className="bg-white rounded-2xl shadow-card divide-y divide-dark-50">
          {notifications.map(n => {
            const cfg = TYPE_CONFIG[n.type]
            const Icon = cfg.icon
            return (
              <div
                key={n.id}
                onClick={() => !n.is_read && markRead(n.id)}
                className={cn(
                  'flex items-start gap-4 px-5 py-4 cursor-pointer hover:bg-cream-50 transition-colors group',
                  !n.is_read && 'bg-peach-50/30'
                )}
              >
                <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center shrink-0', cfg.bg)}>
                  <Icon className={cn('w-4 h-4', cfg.color)} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-dark-800">{n.title}</p>
                    {!n.is_read && (
                      <span className="w-2 h-2 rounded-full bg-peach-500 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-dark-500 mt-0.5">{n.body}</p>
                  <p className="text-xs text-dark-300 mt-1">{formatRelativeTime(n.created_at)}</p>
                </div>

                <button
                  onClick={e => { e.stopPropagation(); deleteNotification(n.id) }}
                  className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-dark-300 hover:text-danger-500 hover:bg-danger-50 transition-all shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="text-center py-16">
          <div className="w-16 h-16 rounded-2xl bg-cream-200 flex items-center justify-center mx-auto mb-4">
            <Bell className="w-8 h-8 text-dark-300" />
          </div>
          <h3 className="text-lg font-bold text-dark-700 mb-1">No notifications</h3>
          <p className="text-dark-400 text-sm">
            Budget alerts, bill reminders and goal milestones will appear here
          </p>
        </div>
      )}
    </div>
  )
}

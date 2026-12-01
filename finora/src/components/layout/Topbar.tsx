import { Menu, Bell } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'

const pageTitles: Record<string, string> = {
  '/dashboard':     'Dashboard',
  '/accounts':      'Accounts',
  '/transactions':  'Transactions',
  '/budgets':       'Budgets',
  '/goals':         'Savings Goals',
  '/bills':         'Bills & Reminders',
  '/analytics':     'Analytics',
  '/notifications': 'Notifications',
  '/settings':      'Settings',
}

interface TopbarProps {
  onMenuClick: () => void
}

export default function Topbar({ onMenuClick }: TopbarProps) {
  const location = useLocation()
  const { profile } = useAuthStore()
  const title = pageTitles[location.pathname] || 'FINORA'

  return (
    <header className="h-16 bg-white border-b border-dark-100 flex items-center justify-between px-4 lg:px-6 shrink-0">

      {/* Left — menu button + page title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg text-dark-500 hover:bg-cream-100 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-semibold text-dark-800">{title}</h1>
      </div>

      {/* Right — notifications + currency badge */}
      <div className="flex items-center gap-2">

        {/* Currency badge */}
        <div className="hidden sm:flex items-center bg-cream-100 px-3 py-1.5 rounded-full">
          <span className="text-xs font-semibold text-dark-600">
            {profile?.default_currency || 'NGN'}
          </span>
        </div>

        {/* Notifications */}
        <Link
          to="/notifications"
          className="relative p-2 rounded-lg text-dark-500 hover:bg-cream-100 transition-colors"
        >
          <Bell className="w-5 h-5" />
        </Link>

      </div>
    </header>
  )
}

import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Wallet, ArrowLeftRight, PieChart,
  Target, Receipt, BarChart3, Bell, Settings, LogOut, X, Zap
} from 'lucide-react'

import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { cn } from '@/lib/utils'
import { initials } from '@/lib/utils'

const navItems = [
  { to: '/dashboard',          icon: LayoutDashboard, label: 'Dashboard'     },
  { to: '/accounts',           icon: Wallet,          label: 'Accounts'      },
  { to: '/transactions',       icon: ArrowLeftRight,  label: 'Transactions'  },
  { to: '/transfers',          icon: ArrowLeftRight,  label: 'Transfers'     },
  { to: '/budgets',            icon: PieChart,        label: 'Budgets'       },
  { to: '/goals',              icon: Target,          label: 'Goals'         },
  { to: '/bills',              icon: Receipt,         label: 'Bills'         },
  { to: '/analytics',          icon: BarChart3,       label: 'Analytics'     },
  { to: '/notifications',      icon: Bell,            label: 'Notifications' },
  { to: '/settings/daily-limit',icon: Zap,            label: 'Daily Limit'   },
  { to: '/settings',           icon: Settings,        label: 'Settings'      },
]


interface SidebarProps {
  open:    boolean
  onClose: () => void
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const navigate  = useNavigate()
  const { profile, reset } = useAuthStore()

  async function handleLogout() {
    await supabase.auth.signOut()
    reset()
    navigate('/login')
  }

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-dark-900/40 backdrop-blur-sm z-20 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar panel */}
      <aside className={cn(
        'fixed top-0 left-0 h-full w-64 bg-dark-900 flex flex-col z-30 transition-transform duration-300',
        'lg:translate-x-0 lg:static lg:z-auto',
        open ? 'translate-x-0' : '-translate-x-full'
      )}>

        {/* Logo */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-dark-700">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-brand flex items-center justify-center shadow-glow">
              <span className="text-white font-bold text-sm">F</span>
            </div>
            <span className="text-white font-bold text-lg font-poppins">
              FIN<span className="text-peach-400">ORA</span>
            </span>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden text-dark-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) => cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-peach-500/20 text-peach-400'
                  : 'text-dark-300 hover:bg-dark-800 hover:text-white'
              )}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* User profile + logout */}
        <div className="px-3 py-4 border-t border-dark-700">
          <div className="flex items-center gap-3 px-3 py-2 mb-1">
            <div className="w-8 h-8 rounded-full bg-gradient-brand flex items-center justify-center shrink-0">
              <span className="text-white text-xs font-bold">
                {profile?.full_name ? initials(profile.full_name) : 'U'}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-white text-sm font-semibold truncate">
                {profile?.full_name || 'User'}
              </p>
              <p className="text-dark-400 text-xs truncate">
                {profile?.default_currency || 'NGN'}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-dark-300 hover:bg-dark-800 hover:text-danger-400 transition-all duration-200 w-full"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            Sign out
          </button>
        </div>

      </aside>
    </>
  )
}

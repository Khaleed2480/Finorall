import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Wallet,
  ArrowLeftRight, PieChart, Settings
} from 'lucide-react'
import { cn } from '@/lib/utils'

const items = [
  { to: '/dashboard',   icon: LayoutDashboard, label: 'Home'     },
  { to: '/accounts',    icon: Wallet,          label: 'Accounts' },
  { to: '/transactions',icon: ArrowLeftRight,  label: 'Txns'     },
  { to: '/budgets',     icon: PieChart,        label: 'Budgets'  },
  { to: '/settings',    icon: Settings,        label: 'Settings' },
]

export default function BottomNav() {
  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-dark-100 z-20 px-2 pb-safe">
      <div className="flex items-center justify-around">
        {items.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => cn(
              'flex flex-col items-center gap-0.5 py-3 px-3 rounded-xl transition-all duration-200 min-w-0',
              isActive
                ? 'text-peach-500'
                : 'text-dark-400 hover:text-dark-600'
            )}
          >
            <item.icon className="w-5 h-5 shrink-0" />
            <span className="text-[10px] font-semibold">{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

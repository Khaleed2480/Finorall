import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  TrendingUp,
  Wallet,
  PieChart,
  Receipt,
  BarChart2,
  ArrowRight,
  ChevronRight,
} from 'lucide-react'
import Button from '@/components/ui/Button'
import { useAuth } from '@/hooks/useAuth'

// ── Session flag ──────────────────────────────────────────────────────────────
// Written when the user dismisses the welcome page. Prevents them from landing
// back here if they hit the browser back button during onboarding. Cleared
// automatically when the browser session ends, which is fine — by the time a
// returning user opens a new session, onboarding_complete will be true and
// OnboardingRoute will redirect them to /dashboard before this page loads.

const WELCOME_SEEN_KEY = 'finora_welcome_seen'

function markWelcomeSeen() {
  try { sessionStorage.setItem(WELCOME_SEEN_KEY, '1') } catch { /* ignore */ }
}

function hasSeenWelcome(): boolean {
  try { return sessionStorage.getItem(WELCOME_SEEN_KEY) === '1' } catch { return false }
}

// ── Feature list ──────────────────────────────────────────────────────────────

const FEATURES = [
  {
    icon:        TrendingUp,
    color:       'bg-success-50 text-success-600',
    title:       'Track income and expenses',
    description: 'Log every transaction in seconds. Categorise your spending and always know where your money is going.',
  },
  {
    icon:        Wallet,
    color:       'bg-peach-50 text-peach-600',
    title:       'Manage multiple accounts',
    description: 'Bank accounts, cash, mobile money, credit cards — see all your balances in one place, in any currency.',
  },
  {
    icon:        PieChart,
    color:       'bg-warning-50 text-warning-600',
    title:       'Set budgets and savings goals',
    description: 'Define monthly or weekly spending limits by category. Set a savings target and watch your progress grow.',
  },
  {
    icon:        Receipt,
    color:       'bg-cream-200 text-dark-600',
    title:       'Never miss a bill',
    description: 'Add your recurring bills and get reminders before they are due. Mark them paid in one tap.',
  },
  {
    icon:        BarChart2,
    color:       'bg-peach-50 text-peach-500',
    title:       'Understand your spending',
    description: 'Visual charts show your cash flow over time, your top spending categories, and your daily habits.',
  },
]

// ── Main page ─────────────────────────────────────────────────────────────────

export default function WelcomePage() {
  const navigate    = useNavigate()
  const { profile } = useAuth()
  const firstName   = profile?.full_name?.split(' ')[0] ?? null

  // If the user dismissed this page earlier in the same browser session
  // (e.g. via the back button), skip straight to onboarding setup.
  useEffect(() => {
    if (hasSeenWelcome()) {
      navigate('/onboarding', { replace: true })
    }
  }, [navigate])

  function proceed() {
    markWelcomeSeen()
    navigate('/onboarding')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-cream-100 via-cream-200 to-peach-50 flex flex-col">

      {/* Background blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-peach-200/30 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-peach-300/20 rounded-full blur-3xl" />
      </div>

      <div className="relative flex-1 flex flex-col items-center justify-start px-4 py-10 sm:py-16">

        {/* Logo + hero */}
        <div className="text-center mb-10 animate-slide-up">

          {/* Wordmark */}
          <div className="flex items-center justify-center gap-2.5 mb-6">
            <div className="w-11 h-11 rounded-xl bg-gradient-brand flex items-center justify-center shadow-glow">
              <span className="text-white font-bold text-xl font-poppins">F</span>
            </div>
            <span className="text-2xl font-bold text-dark-800 font-poppins tracking-tight">
              FINORA
            </span>
          </div>

          {/* Headline */}
          <h1 className="text-3xl sm:text-4xl font-bold text-dark-800 leading-tight mb-3">
            {firstName
              ? <>Welcome, {firstName}.</>
              : <>Your finances,<br />finally under control.</>
            }
          </h1>

          <p className="text-dark-400 text-base sm:text-lg max-w-sm mx-auto leading-relaxed">
            FINORA is your personal finance companion — built for Africa and the
            diaspora. Track every naira, cedi, shilling or dollar in one place.
          </p>
        </div>

        {/* Feature cards */}
        <div className="w-full max-w-lg space-y-3 mb-10 animate-fade-in">
          {FEATURES.map(({ icon: Icon, color, title, description }) => (
            <div
              key={title}
              className="flex items-start gap-4 bg-white rounded-2xl px-5 py-4 shadow-card"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-dark-800 mb-0.5">{title}</p>
                <p className="text-xs text-dark-400 leading-relaxed">{description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="w-full max-w-lg animate-slide-up">
          <Button
            onClick={proceed}
            fullWidth
            size="lg"
            className="mb-3"
          >
            Get started
            <ArrowRight className="w-5 h-5" />
          </Button>

          <button
            type="button"
            onClick={proceed}
            className="w-full flex items-center justify-center gap-1 text-sm text-dark-400 hover:text-dark-600 transition-colors py-2"
          >
            Skip for now
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Footer note */}
        <p className="text-xs text-dark-300 mt-8 text-center">
          Setup takes less than two minutes.
        </p>

      </div>
    </div>
  )
}

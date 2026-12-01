import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { ALL_COUNTRIES, SUPPORTED_CURRENCIES, ACCOUNT_TYPES } from '@/lib/constants'
import { useAuthStore } from '@/store/authStore'
import Button from '@/components/ui/Button'
import Input  from '@/components/ui/Input'
import Alert  from '@/components/ui/Alert'
import {
  User, MapPin, Wallet, Building2,
  ChevronRight, ChevronLeft, Check
} from 'lucide-react'
import { cn } from '@/lib/utils'

// ── Types ────────────────────────────────────────────────────────────────────

interface StepOneData {
  full_name: string
  country:   string
}

interface StepTwoData {
  default_currency: string
}

interface StepThreeData {
  account_name:    string
  account_type:    string
  account_currency: string
  opening_balance: string
}

// ── Step indicators ──────────────────────────────────────────────────────────

function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center justify-center gap-2 mb-8">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={cn(
            'rounded-full transition-all duration-300',
            i < current
              ? 'w-6 h-2 bg-peach-500'
              : i === current
              ? 'w-8 h-2 bg-peach-500'
              : 'w-2 h-2 bg-dark-100'
          )}
        />
      ))}
    </div>
  )
}

// ── Step 1 — Personal details ────────────────────────────────────────────────

function StepOne({
  data,
  onChange,
  onNext,
}: {
  data: StepOneData
  onChange: (d: StepOneData) => void
  onNext: () => void
}) {
  const [errors, setErrors] = useState<Partial<StepOneData>>({})

  function validate() {
    const e: Partial<StepOneData> = {}
    if (!data.full_name.trim() || data.full_name.trim().length < 2) {
      e.full_name = 'Enter your full name'
    }
    if (!data.country) {
      e.country = 'Select your country'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function handleNext() {
    if (validate()) onNext()
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-dark-800">Tell us about yourself</h2>
        <p className="text-dark-400 text-sm mt-1">This helps us personalise your experience</p>
      </div>

      <Input
        label="Full name"
        type="text"
        placeholder="Amara Okafor"
        leftIcon={<User className="w-4 h-4" />}
        value={data.full_name}
        onChange={e => onChange({ ...data, full_name: e.target.value })}
        error={errors.full_name}
      />

      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-dark-700">
          Country
        </label>
        <div className="relative">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
          <select
            value={data.country}
            onChange={e => onChange({ ...data, country: e.target.value })}
            className={cn(
              'w-full rounded-xl border bg-white pl-10 pr-4 py-2.5 text-sm text-dark-800 transition-all duration-200 appearance-none',
              'focus:outline-none focus:ring-2 focus:ring-peach-500 focus:border-transparent',
              errors.country ? 'border-danger-500' : 'border-dark-100 hover:border-dark-200'
            )}
          >
            <option value="">Select your country</option>
            <optgroup label="Africa">
              {ALL_COUNTRIES.filter(c =>
                ['NG','GH','KE','ZA','UG','TZ','RW','ET','MA','EG','SN','CI','CM']
                .includes(c.code)
              ).map(c => (
                <option key={c.code} value={c.code}>{c.name}</option>
              ))}
            </optgroup>
            <optgroup label="Other">
              {ALL_COUNTRIES.filter(c =>
                !['NG','GH','KE','ZA','UG','TZ','RW','ET','MA','EG','SN','CI','CM']
                .includes(c.code)
              ).map(c => (
                <option key={c.code} value={c.code}>{c.name}</option>
              ))}
            </optgroup>
          </select>
        </div>
        {errors.country && (
          <p className="text-xs text-danger-500 font-medium">{errors.country}</p>
        )}
      </div>

      <Button onClick={handleNext} fullWidth size="lg">
        Continue <ChevronRight className="w-4 h-4" />
      </Button>
    </div>
  )
}

// ── Step 2 — Default currency ─────────────────────────────────────────────────

function StepTwo({
  data,
  onChange,
  onNext,
  onBack,
}: {
  data: StepTwoData
  onChange: (d: StepTwoData) => void
  onNext: () => void
  onBack: () => void
}) {
  const [error, setError] = useState('')

  function handleNext() {
    if (!data.default_currency) {
      setError('Select a currency')
      return
    }
    onNext()
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-dark-800">Your main currency</h2>
        <p className="text-dark-400 text-sm mt-1">
          Used for your dashboard totals and reports
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
        {SUPPORTED_CURRENCIES.map(c => (
          <button
            key={c.code}
            type="button"
            onClick={() => {
              onChange({ default_currency: c.code })
              setError('')
            }}
            className={cn(
              'flex items-center gap-3 p-3 rounded-xl border text-left transition-all duration-200',
              data.default_currency === c.code
                ? 'border-peach-500 bg-peach-50 shadow-glow'
                : 'border-dark-100 bg-white hover:border-peach-300 hover:bg-peach-50/50'
            )}
          >
            <span className="text-lg font-bold text-peach-500 w-8 shrink-0">
              {c.symbol}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-dark-800">{c.code}</p>
              <p className="text-xs text-dark-400 truncate">{c.name}</p>
            </div>
            {data.default_currency === c.code && (
              <Check className="w-4 h-4 text-peach-500 ml-auto shrink-0" />
            )}
          </button>
        ))}
      </div>

      {error && <p className="text-xs text-danger-500 font-medium">{error}</p>}

      <div className="flex gap-3">
        <Button onClick={onBack} variant="secondary" size="lg" className="flex-1">
          <ChevronLeft className="w-4 h-4" /> Back
        </Button>
        <Button onClick={handleNext} size="lg" className="flex-1">
          Continue <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}

// ── Step 3 — First account ────────────────────────────────────────────────────

function StepThree({
  data,
  onChange,
  onBack,
  onSubmit,
  loading,
  error,
}: {
  data: StepThreeData
  onChange: (d: StepThreeData) => void
  onBack: () => void
  onSubmit: () => void
  loading: boolean
  error: string
}) {
  const [errors, setErrors] = useState<Partial<StepThreeData>>({})

  function validate() {
    const e: Partial<StepThreeData> = {}
    if (!data.account_name.trim()) e.account_name = 'Enter an account name'
    if (!data.account_type)        e.account_type = 'Select an account type'
    if (!data.account_currency)    e.account_currency = 'Select a currency'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function handleSubmit() {
    if (validate()) onSubmit()
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-dark-800">Add your first account</h2>
        <p className="text-dark-400 text-sm mt-1">
          You can add more accounts later
        </p>
      </div>

      {error && <Alert type="error" message={error} />}

      <Input
        label="Account name"
        type="text"
        placeholder="e.g. GTBank Savings"
        leftIcon={<Building2 className="w-4 h-4" />}
        value={data.account_name}
        onChange={e => onChange({ ...data, account_name: e.target.value })}
        error={errors.account_name}
      />

      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-dark-700">Account type</label>
        <div className="grid grid-cols-2 gap-2">
          {ACCOUNT_TYPES.map(t => (
            <button
              key={t.value}
              type="button"
              onClick={() => onChange({ ...data, account_type: t.value })}
              className={cn(
                'p-3 rounded-xl border text-sm font-medium transition-all duration-200 text-left',
                data.account_type === t.value
                  ? 'border-peach-500 bg-peach-50 text-peach-700'
                  : 'border-dark-100 bg-white hover:border-peach-300 text-dark-600'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        {errors.account_type && (
          <p className="text-xs text-danger-500 font-medium">{errors.account_type}</p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-dark-700">Currency</label>
        <div className="relative">
          <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
          <select
            value={data.account_currency}
            onChange={e => onChange({ ...data, account_currency: e.target.value })}
            className={cn(
              'w-full rounded-xl border bg-white pl-10 pr-4 py-2.5 text-sm text-dark-800 transition-all duration-200 appearance-none',
              'focus:outline-none focus:ring-2 focus:ring-peach-500 focus:border-transparent',
              errors.account_currency ? 'border-danger-500' : 'border-dark-100 hover:border-dark-200'
            )}
          >
            <option value="">Select currency</option>
            {SUPPORTED_CURRENCIES.map(c => (
              <option key={c.code} value={c.code}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>
        </div>
        {errors.account_currency && (
          <p className="text-xs text-danger-500 font-medium">{errors.account_currency}</p>
        )}
      </div>

      <Input
        label="Opening balance (optional)"
        type="number"
        placeholder="0.00"
        value={data.opening_balance}
        onChange={e => onChange({ ...data, opening_balance: e.target.value })}
        hint="Enter the current balance of this account"
      />

      <div className="flex gap-3">
        <Button onClick={onBack} variant="secondary" size="lg" className="flex-1">
          <ChevronLeft className="w-4 h-4" /> Back
        </Button>
        <Button onClick={handleSubmit} size="lg" loading={loading} className="flex-1">
          Finish setup
        </Button>
      </div>
    </div>
  )
}

// ── Main onboarding page ──────────────────────────────────────────────────────

export default function OnboardingPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const setProfile = useAuthStore(s => s.setProfile)

  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')

  const [stepOne, setStepOne] = useState<StepOneData>({
    full_name: '',
    country:   '',
  })

  const [stepTwo, setStepTwo] = useState<StepTwoData>({
    default_currency: '',
  })

  const [stepThree, setStepThree] = useState<StepThreeData>({
    account_name:     '',
    account_type:     '',
    account_currency: '',
    opening_balance:  '',
  })
async function handleFinish() {
    if (!user) return
    setLoading(true)
    setError('')

    // 1. Update profile
    const { data: profile, error: profileError } = await (supabase
      .from('profiles') as any)
      .update({
        full_name:           stepOne.full_name,
        country:             stepOne.country,
        default_currency:    stepTwo.default_currency,
        onboarding_complete: true,
        updated_at:          new Date().toISOString(),
      })
      .eq('id', user.id)
      .select('*')
      .single()

    if (profileError) {
      setError(profileError.message)
      setLoading(false)
      return
    }

    // 2. Create first account
    const { error: accountError } = await (supabase
      .from('accounts') as any)
      .insert({
        user_id:         user.id,
        name:            stepThree.account_name,
        type:            stepThree.account_type,
        currency:        stepThree.account_currency,
        opening_balance: stepThree.opening_balance || '0',
      })

    if (accountError) {
      setError(accountError.message)
      setLoading(false)
      return
    }

    // 3. Update local store
    if (profile) {
      setProfile(profile)
    }

    navigate('/dashboard')
  }


  


  return (
    <div className="min-h-screen bg-gradient-to-br from-cream-100 via-cream-200 to-peach-50 flex items-center justify-center p-4">

      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-peach-200/30 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-peach-300/20 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">

        {/* Logo */}
        <div className="text-center mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-brand flex items-center justify-center mx-auto shadow-glow mb-2">
            <span className="text-white font-bold text-lg font-poppins">F</span>
          </div>
          <p className="text-sm text-dark-400 font-medium">
            Step {step + 1} of 3
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-card-md p-8">
          <StepIndicator current={step} total={3} />

          {step === 0 && (
            <StepOne
              data={stepOne}
              onChange={setStepOne}
              onNext={() => setStep(1)}
            />
          )}

          {step === 1 && (
            <StepTwo
              data={stepTwo}
              onChange={setStepTwo}
              onNext={() => setStep(2)}
              onBack={() => setStep(0)}
            />
          )}

          {step === 2 && (
            <StepThree
              data={stepThree}
              onChange={setStepThree}
              onBack={() => setStep(1)}
              onSubmit={handleFinish}
              loading={loading}
              error={error}
            />
          )}
        </div>

      </div>
    </div>
  )
}

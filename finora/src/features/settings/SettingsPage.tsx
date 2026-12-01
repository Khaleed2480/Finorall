import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { User, Globe, Bell, Shield, LogOut } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { useAuthStore } from '@/store/authStore'
import { useNavigate } from 'react-router-dom'
import { SUPPORTED_CURRENCIES, ALL_COUNTRIES } from '@/lib/constants'
import { initials, cn } from '@/lib/utils'
import Button from '@/components/ui/Button'
import Input  from '@/components/ui/Input'
import Alert  from '@/components/ui/Alert'

// ── Schema ────────────────────────────────────────────────────────────────────

const profileSchema = z.object({
  full_name:        z.string().min(2, 'Enter your full name'),
  phone:            z.string().optional(),
  country:          z.string().min(1, 'Select a country'),
  default_currency: z.string().min(1, 'Select a currency'),
})

type ProfileFormData = z.infer<typeof profileSchema>

// ── Section wrapper ───────────────────────────────────────────────────────────

function Section({
  title,
  icon: Icon,
  children,
}: {
  title:    string
  icon:     React.ElementType
  children: React.ReactNode
}) {
  return (
    <div className="bg-white rounded-2xl shadow-card overflow-hidden">
      <div className="flex items-center gap-3 px-6 py-4 border-b border-dark-100">
        <div className="w-8 h-8 rounded-lg bg-peach-50 flex items-center justify-center">
          <Icon className="w-4 h-4 text-peach-600" />
        </div>
        <h3 className="text-base font-bold text-dark-800">{title}</h3>
      </div>
      <div className="px-6 py-5">
        {children}
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const navigate  = useNavigate()
  const { user, profile } = useAuth()
  const { setProfile, reset } = useAuthStore()

  const [saving,   setSaving]   = useState(false)
  const [success,  setSuccess]  = useState('')
  const [error,    setError]    = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name:        profile?.full_name        ?? '',
      phone:            profile?.phone            ?? '',
      country:          profile?.country          ?? '',
      default_currency: profile?.default_currency ?? '',
    },
  })

  async function onSubmit(data: ProfileFormData) {
    setSaving(true)
    setError('')
    setSuccess('')

    const { data: updated, error: err } = await (supabase.from('profiles') as any)
      .update({
        full_name:        data.full_name,
        phone:            data.phone || null,
        country:          data.country,
        default_currency: data.default_currency,
        updated_at:       new Date().toISOString(),
      })
      .eq('id', user!.id)
      .select('*')
      .single()

    if (err) {
      setError(err.message)
      setSaving(false)
      return
    }

    setProfile(updated)
    setSuccess('Profile updated successfully')
    setSaving(false)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    reset()
    navigate('/login')
  }

  async function handleChangePassword() {
    if (!user?.email) return
    const { error: err } = await supabase.auth.resetPasswordForEmail(
      user.email,
      { redirectTo: `${window.location.origin}/reset-password` }
    )
    if (err) {
      setError(err.message)
    } else {
      setSuccess('Password reset email sent. Check your inbox.')
    }
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">

      <div>
        <h2 className="text-2xl font-bold text-dark-800">Settings</h2>
        <p className="text-dark-400 text-sm mt-0.5">Manage your profile and preferences</p>
      </div>

      {error   && <Alert type="error"   message={error}   onClose={() => setError('')}   />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess('')} />}

      {/* Avatar */}
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-gradient-brand flex items-center justify-center shadow-glow">
          <span className="text-white text-xl font-bold">
            {profile?.full_name ? initials(profile.full_name) : 'U'}
          </span>
        </div>
        <div>
          <p className="text-base font-bold text-dark-800">
            {profile?.full_name || 'Your Name'}
          </p>
          <p className="text-sm text-dark-400">{user?.email}</p>
        </div>
      </div>

      {/* Profile */}
      <Section title="Profile" icon={User}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Full name"
            placeholder="Your full name"
            error={errors.full_name?.message}
            {...register('full_name')}
          />

          <Input
            label="Phone number (optional)"
            type="tel"
            placeholder="+234 800 000 0000"
            {...register('phone')}
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-dark-700">Country</label>
            <select
              {...register('country')}
              className="w-full rounded-xl border border-dark-100 bg-white px-4 py-2.5 text-sm text-dark-800 focus:outline-none focus:ring-2 focus:ring-peach-500"
            >
              <option value="">Select country</option>
              {ALL_COUNTRIES.map(c => (
                <option key={c.code} value={c.code}>{c.name}</option>
              ))}
            </select>
            {errors.country && (
              <p className="text-xs text-danger-500">{errors.country.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-dark-700">Default currency</label>
            <select
              {...register('default_currency')}
              className="w-full rounded-xl border border-dark-100 bg-white px-4 py-2.5 text-sm text-dark-800 focus:outline-none focus:ring-2 focus:ring-peach-500"
            >
              <option value="">Select currency</option>
              {SUPPORTED_CURRENCIES.map(c => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
            {errors.default_currency && (
              <p className="text-xs text-danger-500">{errors.default_currency.message}</p>
            )}
          </div>

          <Button type="submit" loading={saving}>
            Save changes
          </Button>
        </form>
      </Section>

      {/* Security */}
      <Section title="Security" icon={Shield}>
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2">
            <div>
              <p className="text-sm font-semibold text-dark-700">Password</p>
              <p className="text-xs text-dark-400">Change your account password</p>
            </div>
            <Button variant="secondary" size="sm" onClick={handleChangePassword}>
              Change password
            </Button>
          </div>

          <div className="flex items-center justify-between py-2 border-t border-dark-50">
            <div>
              <p className="text-sm font-semibold text-dark-700">Email address</p>
              <p className="text-xs text-dark-400">{user?.email}</p>
            </div>
          </div>
        </div>
      </Section>

      {/* Preferences */}
      <Section title="Preferences" icon={Globe}>
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2">
            <div>
              <p className="text-sm font-semibold text-dark-700">Connected banks</p>
              <p className="text-xs text-dark-400">
                Bank connections via licensed providers — coming soon
              </p>
            </div>
            <span className="text-xs bg-cream-200 text-dark-500 px-2.5 py-1 rounded-full font-medium">
              Soon
            </span>
          </div>
        </div>
      </Section>

      {/* Sign out */}
      <Section title="Account" icon={LogOut}>
        <div className="flex items-center justify-between py-2">
          <div>
            <p className="text-sm font-semibold text-dark-700">Sign out</p>
            <p className="text-xs text-dark-400">Sign out of your FINORA account</p>
          </div>
          <Button variant="danger" size="sm" onClick={handleLogout}>
            Sign out
          </Button>
        </div>
      </Section>

    </div>
  )
}

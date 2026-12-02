import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link } from 'react-router-dom'
import { Mail, Lock, User, CheckCircle } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import Button from '@/components/ui/Button'
import Input  from '@/components/ui/Input'
import Alert  from '@/components/ui/Alert'

const schema = z.object({
  full_name:        z.string().min(2, 'Enter your full name'),
  email:            z.string().email('Enter a valid email address'),
  password:         z.string().min(8, 'Password must be at least 8 characters'),
  confirm_password: z.string(),
}).refine(d => d.password === d.confirm_password, {
  message: 'Passwords do not match',
  path:    ['confirm_password'],
})

type FormData = z.infer<typeof schema>

function friendlySignupError(message: string): string {
  const lower = message.toLowerCase()
  if (lower.includes('after') && lower.includes('second')) {
    return 'Please wait a moment before trying again.'
  }
  if (lower.includes('already registered') || lower.includes('user already exists')) {
    return 'An account with this email already exists. Try signing in instead.'
  }
  if (lower.includes('invalid email')) {
    return 'That email address doesn\'t look right. Please check and try again.'
  }
  if (lower.includes('password')) {
    return 'Your password doesn\'t meet the requirements. Please choose a stronger password.'
  }
  return 'Something went wrong. Please try again.'
}

export default function RegisterPage() {
  const [error,     setError]     = useState('')
  const [loading,   setLoading]   = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [sentEmail, setSentEmail] = useState('')

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function onSubmit(data: FormData) {
    setLoading(true)
    setError('')

    const { error: authError } = await supabase.auth.signUp({
      email:    data.email,
      password: data.password,
      options: {
        data: {
          full_name: data.full_name,
        },
      },
    })

    if (authError) {
      setError(friendlySignupError(authError.message))
      setLoading(false)
      return
    }

    setSentEmail(data.email)
    setSubmitted(true)
    setLoading(false)
  }

  if (submitted) {
    return (
      <div className="bg-white rounded-2xl shadow-card-md p-8 animate-slide-up text-center">
        <div className="flex items-center justify-center mb-4">
          <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center">
            <CheckCircle className="w-7 h-7 text-green-600" />
          </div>
        </div>

        <h2 className="text-2xl font-bold text-dark-800 mb-2">Check your inbox</h2>
        <p className="text-dark-400 text-sm mb-1">
          We sent a verification link to
        </p>
        <p className="text-dark-700 font-semibold text-sm mb-5 break-all">
          {sentEmail}
        </p>
        <p className="text-dark-400 text-sm mb-6">
          Click the link in that email to confirm your account, then come back here to sign in.
        </p>

        <Link
          to="/login"
          className="inline-block w-full text-center bg-gradient-brand text-white font-semibold py-3 px-4 rounded-xl hover:opacity-90 transition-opacity"
        >
          Go to sign in
        </Link>

        <p className="text-xs text-dark-300 mt-5">
          Didn't receive it? Check your spam folder or{' '}
          <button
            type="button"
            onClick={() => { setSubmitted(false); setError('') }}
            className="text-peach-600 hover:text-peach-700 font-medium underline"
          >
            try again
          </button>
          .
        </p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl shadow-card-md p-8 animate-slide-up">
      <h2 className="text-2xl font-bold text-dark-800 mb-1">Create your account</h2>
      <p className="text-dark-400 text-sm mb-6">Start managing your finances today</p>

      {error && (
        <Alert
          type="error"
          message={error}
          onClose={() => setError('')}
          className="mb-5"
        />
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Full name"
          type="text"
          placeholder="Amara Okafor"
          leftIcon={<User className="w-4 h-4" />}
          error={errors.full_name?.message}
          {...register('full_name')}
        />

        <Input
          label="Email address"
          type="email"
          placeholder="you@example.com"
          leftIcon={<Mail className="w-4 h-4" />}
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="Password"
          type="password"
          placeholder="At least 8 characters"
          leftIcon={<Lock className="w-4 h-4" />}
          error={errors.password?.message}
          hint="Use a mix of letters, numbers and symbols"
          {...register('password')}
        />

        <Input
          label="Confirm password"
          type="password"
          placeholder="Repeat your password"
          leftIcon={<Lock className="w-4 h-4" />}
          error={errors.confirm_password?.message}
          {...register('confirm_password')}
        />

        <Button
          type="submit"
          loading={loading}
          disabled={loading}
          fullWidth
          size="lg"
          className="mt-2"
        >
          Create account
        </Button>
      </form>

      <p className="text-center text-sm text-dark-400 mt-6">
        Already have an account?{' '}
        <Link
          to="/login"
          className="text-peach-600 hover:text-peach-700 font-semibold transition-colors"
        >
          Sign in
        </Link>
      </p>
    </div>
  )
}

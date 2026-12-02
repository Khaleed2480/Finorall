import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Lock } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import Button from '@/components/ui/Button'
import Input  from '@/components/ui/Input'
import Alert  from '@/components/ui/Alert'

const schema = z.object({
  email:    z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

type FormData = z.infer<typeof schema>

function friendlyLoginError(message: string): string {
  const lower = message.toLowerCase()
  if (lower.includes('email not confirmed')) {
    return 'You need to verify your email before signing in. Check your inbox for the confirmation link.'
  }
  if (lower.includes('invalid login credentials') || lower.includes('invalid credentials')) {
    return 'Incorrect email or password. Please try again.'
  }
  if (lower.includes('after') && lower.includes('second')) {
    return 'Please wait a moment before trying again.'
  }
  if (lower.includes('too many requests') || lower.includes('rate limit')) {
    return 'Too many attempts. Please wait a few minutes before trying again.'
  }
  return 'Something went wrong. Please try again.'
}

export default function LoginPage() {
  const navigate  = useNavigate()
  const [error,   setError]   = useState('')
  const [loading, setLoading] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function onSubmit(data: FormData) {
    setLoading(true)
    setError('')

    const { error: authError } = await supabase.auth.signInWithPassword({
      email:    data.email,
      password: data.password,
    })

    if (authError) {
      setError(friendlyLoginError(authError.message))
      setLoading(false)
      return
    }

    navigate('/dashboard')
  }

  return (
    <div className="bg-white rounded-2xl shadow-card-md p-8 animate-slide-up">
      <h2 className="text-2xl font-bold text-dark-800 mb-1">Welcome back</h2>
      <p className="text-dark-400 text-sm mb-6">Sign in to your FINORA account</p>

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
          placeholder="Enter your password"
          leftIcon={<Lock className="w-4 h-4" />}
          error={errors.password?.message}
          {...register('password')}
        />

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-sm text-peach-600 hover:text-peach-700 font-medium transition-colors"
          >
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          loading={loading}
          disabled={loading}
          fullWidth
          size="lg"
          className="mt-2"
        >
          Sign in
        </Button>
      </form>

      <p className="text-center text-sm text-dark-400 mt-6">
        Don't have an account?{' '}
        <Link
          to="/register"
          className="text-peach-600 hover:text-peach-700 font-semibold transition-colors"
        >
          Create one
        </Link>
      </p>
    </div>
  )
}

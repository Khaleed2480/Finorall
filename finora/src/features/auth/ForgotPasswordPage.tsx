import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link } from 'react-router-dom'
import { Mail, ArrowLeft } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import Button from '@/components/ui/Button'
import Input  from '@/components/ui/Input'
import Alert  from '@/components/ui/Alert'

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
})

type FormData = z.infer<typeof schema>

export default function ForgotPasswordPage() {
  const [error,   setError]   = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function onSubmit(data: FormData) {
    setLoading(true)
    setError('')

    const { error: authError } = await supabase.auth.resetPasswordForEmail(
      data.email,
      { redirectTo: `${window.location.origin}/reset-password` }
    )

    if (authError) {
      setError(authError.message)
      setLoading(false)
      return
    }

    setSuccess(true)
    setLoading(false)
  }

  return (
    <div className="bg-white rounded-2xl shadow-card-md p-8 animate-slide-up">
      <Link
        to="/login"
        className="inline-flex items-center gap-1.5 text-sm text-dark-400 hover:text-dark-600 transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to sign in
      </Link>

      <h2 className="text-2xl font-bold text-dark-800 mb-1">Reset your password</h2>
      <p className="text-dark-400 text-sm mb-6">
        Enter your email and we will send you a reset link
      </p>

      {error && (
        <Alert
          type="error"
          message={error}
          onClose={() => setError('')}
          className="mb-5"
        />
      )}

      {success ? (
        <Alert
          type="success"
          message="Check your email for a password reset link. It may take a minute to arrive."
          className="mb-5"
        />
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Email address"
            type="email"
            placeholder="you@example.com"
            leftIcon={<Mail className="w-4 h-4" />}
            error={errors.email?.message}
            {...register('email')}
          />

          <Button
            type="submit"
            loading={loading}
            fullWidth
            size="lg"
          >
            Send reset link
          </Button>
        </form>
      )}
    </div>
  )
}

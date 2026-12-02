import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

export default function ProtectedRoute() {
  const { user, profile, loading } = useAuth()

  // Show nothing while checking session
  if (loading) {
    return (
      <div className="min-h-screen bg-cream-100 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-brand flex items-center justify-center mx-auto shadow-glow">
            <span className="text-white font-bold text-xl">F</span>
          </div>
          <div className="flex items-center gap-2 text-dark-400 text-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-peach-500 animate-bounce [animation-delay:0ms]" />
            <span className="w-1.5 h-1.5 rounded-full bg-peach-500 animate-bounce [animation-delay:150ms]" />
            <span className="w-1.5 h-1.5 rounded-full bg-peach-500 animate-bounce [animation-delay:300ms]" />
          </div>
        </div>
      </div>
    )
  }

  // Not logged in
  if (!user) {
    return <Navigate to="/login" replace />
  }

  // Logged in but onboarding not complete — show welcome page first
  if (profile && !profile.onboarding_complete) {
    return <Navigate to="/welcome" replace />
  }

  return <Outlet />
}

import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

export default function OnboardingRoute() {
  const { user, profile, loading } = useAuth()

  if (loading) return null

  if (!user) {
    return <Navigate to="/login" replace />
  }

  // Already completed onboarding
  if (profile?.onboarding_complete) {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}

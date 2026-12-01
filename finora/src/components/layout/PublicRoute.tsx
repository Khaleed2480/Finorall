import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

export default function PublicRoute() {
  const { user, profile, loading } = useAuth()

  if (loading) return null

  // Already logged in
  if (user) {
    if (profile && !profile.onboarding_complete) {
      return <Navigate to="/onboarding" replace />
    }
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}

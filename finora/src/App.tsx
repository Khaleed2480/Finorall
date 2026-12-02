import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthListener } from '@/hooks/useAuth'

import AuthLayout      from '@/components/layout/AuthLayout'
import AppLayout       from '@/components/layout/AppLayout'
import ProtectedRoute  from '@/components/layout/ProtectedRoute'
import PublicRoute     from '@/components/layout/PublicRoute'
import OnboardingRoute from '@/components/layout/OnboardingRoute'

import LoginPage          from '@/features/auth/LoginPage'
import RegisterPage       from '@/features/auth/RegisterPage'
import ForgotPasswordPage from '@/features/auth/ForgotPasswordPage'
import OnboardingPage     from '@/features/onboarding/OnboardingPage'
import WelcomePage        from '@/features/onboarding/WelcomePage'
import DashboardPage      from '@/features/dashboard/DashboardPage'
import AccountsPage       from '@/features/accounts/AccountsPage'
import TransactionsPage   from '@/features/transactions/TransactionsPage'
import TransfersPage      from '@/features/transactions/TransfersPage'
import BudgetsPage        from '@/features/budgets/BudgetsPage'
import GoalsPage          from '@/features/goals/GoalsPage'
import BillsPage          from '@/features/bills/BillsPage'
import AnalyticsPage      from '@/features/analytics/AnalyticsPage'
import NotificationsPage  from '@/features/notifications/NotificationsPage'
import SettingsPage       from '@/features/settings/SettingsPage'
import DailyLimitPage     from '@/features/settings/DailyLimitPage'
import NotFoundPage       from '@/features/NotFoundPage'

export default function App() {
  useAuthListener()

  return (
    <BrowserRouter>
      <Routes>

        {/* Public routes */}
        <Route element={<PublicRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/login"           element={<LoginPage />} />
            <Route path="/register"        element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          </Route>
        </Route>

        {/* Onboarding */}
        <Route element={<OnboardingRoute />}>
          <Route path="/welcome"    element={<WelcomePage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
        </Route>

        {/* Protected routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard"     element={<DashboardPage />} />
            <Route path="/accounts"      element={<AccountsPage />} />
            <Route path="/transactions"  element={<TransactionsPage />} />
            <Route path="/transfers"     element={<TransfersPage />} />
            <Route path="/budgets"       element={<BudgetsPage />} />
            <Route path="/goals"         element={<GoalsPage />} />
            <Route path="/bills"         element={<BillsPage />} />
            <Route path="/analytics"     element={<AnalyticsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/settings"      element={<SettingsPage />} />
            <Route path="/settings/daily-limit" element={<DailyLimitPage />} />
          </Route>
        </Route>

        {/* Root redirect */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* 404 */}
        <Route path="*" element={<NotFoundPage />} />

      </Routes>
    </BrowserRouter>
  )
}

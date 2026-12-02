# FINORA — Project structure and conventions

## Repository layout

```
finora/                        ← git repository root
├── .kiro/
│   └── steering/              ← Kiro project documentation
├── finora/                    ← the application (Vite + React project)
│   ├── src/
│   ├── public/
│   ├── dist/                  ← production build output (not committed)
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── vercel.json
│   └── .env.local             ← VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
└── package.json               ← root-level (workspace wrapper)
```

## Source tree (`finora/src/`)

```
src/
├── App.tsx                    ← router root; mounts useAuthListener
├── main.tsx                   ← ReactDOM entry point
├── index.css                  ← Tailwind directives + global styles
│
├── assets/                    ← static images and SVGs
│
├── components/
│   ├── layout/
│   │   ├── AppLayout.tsx      ← authenticated shell (sidebar + topbar + content)
│   │   ├── AuthLayout.tsx     ← unauthenticated shell (centred card)
│   │   ├── BottomNav.tsx      ← mobile navigation bar
│   │   ├── Sidebar.tsx        ← desktop navigation sidebar
│   │   ├── Topbar.tsx         ← desktop top bar
│   │   ├── ProtectedRoute.tsx ← requires session + completed onboarding
│   │   ├── PublicRoute.tsx    ← redirects authenticated users
│   │   └── OnboardingRoute.tsx← requires session, allows incomplete profile
│   └── ui/
│       ├── Alert.tsx          ← dismissible info/error/success/warning banner
│       ├── Badge.tsx
│       ├── Button.tsx         ← primary, secondary, ghost variants + loading state
│       ├── ConfirmModal.tsx
│       ├── EmptyState.tsx
│       ├── Input.tsx          ← text input with label, icon, error, hint
│       ├── Modal.tsx          ← accessible overlay modal
│       ├── PageHeader.tsx
│       └── Spinner.tsx
│
├── features/                  ← one folder per product area
│   ├── auth/
│   │   ├── LoginPage.tsx
│   │   ├── RegisterPage.tsx
│   │   └── ForgotPasswordPage.tsx
│   ├── onboarding/
│   │   └── OnboardingPage.tsx ← 3-step wizard (profile → currency → first account)
│   ├── dashboard/
│   │   ├── DashboardPage.tsx
│   │   └── DailyLimitCard.tsx
│   ├── accounts/
│   │   ├── AccountsPage.tsx
│   │   └── AccountActivityModal.tsx
│   ├── transactions/
│   │   ├── TransactionsPage.tsx
│   │   └── TransfersPage.tsx
│   ├── budgets/
│   │   └── BudgetsPage.tsx
│   ├── goals/
│   │   └── GoalsPage.tsx
│   ├── bills/
│   │   └── BillsPage.tsx
│   ├── analytics/
│   │   └── AnalyticsPage.tsx
│   ├── notifications/
│   │   └── NotificationsPage.tsx
│   ├── settings/
│   │   ├── SettingsPage.tsx
│   │   └── DailyLimitPage.tsx
│   └── NotFoundPage.tsx
│
├── hooks/
│   └── useAuth.ts             ← useAuthListener (session bootstrap) + useAuth (store accessor)
│
├── lib/
│   ├── supabase.ts            ← Supabase client singleton
│   ├── finance.ts             ← getAccountBalances, createTransfer, getSuggestedRate, computeReceivedAmount
│   ├── bills.ts               ← markBillPaid, getNotificationPreferences, saveNotificationPreferences
│   ├── dailyLimit.ts          ← getDailyLimitStatus, saveDailyLimit
│   ├── constants.ts           ← SUPPORTED_CURRENCIES, EXPENSE_CATEGORIES, INCOME_CATEGORIES, ACCOUNT_TYPES, country lists
│   ├── dates.ts               ← date helpers
│   └── utils.ts               ← cn(), formatCurrency(), formatDate(), formatRelativeTime(), roundTo(), parseAmount(), initials(), truncate()
│
├── store/
│   └── authStore.ts           ← Zustand store: { user, session, profile, loading }
│
└── types/
    ├── database.ts            ← full Database type generated from Supabase schema; convenience aliases
    └── index.ts               ← re-exports database.ts + app-level types (SelectOption, CurrencyInfo, ApiError)
```

## Coding conventions

### TypeScript
- Strict mode enabled.
- All database row types come from `src/types/database.ts`. Convenience aliases (`Profile`, `Account`, `Transaction`, etc.) are used throughout; the raw `Database['public']['Tables']['...']['Row']` form is not used directly in feature code.
- `z.infer<typeof schema>` derives form types from Zod schemas rather than writing them by hand.

### Components
- All components are default-exported functions.
- Sub-components that only exist within a single page (e.g. `BudgetCard`, `GoalCard`) are defined in the same file as the page, above the main export.
- Props interfaces are defined immediately above the component that uses them.

### Forms
- Every form uses `react-hook-form` with a Zod resolver.
- Validation schemas are defined at the top of the file as a `const schema = z.object({...})`.
- Form state (loading, error) lives in local `useState` hooks, not in the form library.

### Supabase queries
- All queries use the typed `supabase` client from `src/lib/supabase.ts`.
- RPC calls that the generated types don't describe yet are wrapped in typed helper functions in `src/lib/` (see `finance.ts`, `bills.ts`, `dailyLimit.ts`) rather than calling `.rpc()` directly in feature code.
- Monetary values returned from the database are always `parseFloat()`-converted before arithmetic. They are stored and inserted as strings.

### Styling
- Class names are composed with `cn()` (clsx + tailwind-merge) from `src/lib/utils.ts`.
- No inline `style` props except for dynamic values that cannot be expressed as Tailwind classes (e.g. progress bar widths, goal ring colours).
- All colours, shadows, and gradients use the custom tokens from `tailwind.config.js`, not raw hex values in class names.

### Error handling
- Auth errors from Supabase are translated to user-friendly messages in `LoginPage.tsx` and `RegisterPage.tsx` before display. Raw Supabase error strings are never shown directly.
- Database errors from feature pages are shown via the `Alert` component with an `onClose` handler.

### File naming
- PascalCase for component files (`DashboardPage.tsx`, `Button.tsx`).
- camelCase for library/utility files (`supabase.ts`, `dailyLimit.ts`).

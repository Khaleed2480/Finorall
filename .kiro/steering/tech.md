# FINORA — Technology stack and architecture

## Runtime and language

- **TypeScript** (~7.0.2) throughout — both application code and configuration.
- **React 19** with functional components and hooks only. No class components.
- **Vite 8** as the build tool and dev server.

## Frontend libraries

| Library | Version | Purpose |
|---|---|---|
| react-router-dom | ^7 | Client-side routing |
| zustand | ^5 | Global auth state |
| react-hook-form | ^7 | Form state and validation |
| zod | ^4 | Schema validation (forms + types) |
| @hookform/resolvers | ^7 | Connects zod schemas to react-hook-form |
| recharts | ^3 | Charts (AreaChart, BarChart, LineChart, PieChart) |
| lucide-react | ^1.84 | Icons |
| clsx + tailwind-merge | latest | Conditional class name composition (`cn()`) |

## Styling

- **Tailwind CSS 3** with a custom design system defined in `tailwind.config.js`.
- Custom colour scales: `cream`, `peach`, `dark`, `success`, `warning`, `danger`.
- Custom shadows: `card`, `card-md`, `card-lg`, `glow`.
- Custom background gradients: `gradient-brand`, `gradient-dark`, `gradient-cream`.
- Custom animations: `fade-in`, `slide-up`, `slide-down`, `slide-right`.
- Font: Poppins (loaded externally, configured as the default sans-serif).
- PostCSS with autoprefixer.

## Backend — Supabase

All backend functionality is handled by Supabase. There is no separate server or API.

### Auth
- Supabase Auth with email/password and email confirmation enabled.
- Session persistence via `localStorage` (Supabase default).
- `autoRefreshToken` and `detectSessionInUrl` both enabled in the client.

### Database
- PostgreSQL hosted on Supabase.
- Tables: `profiles`, `accounts`, `transactions`, `transfers`, `budgets`, `savings_goals`, `recurring_bills`, `daily_limits`, `notifications`, `exchange_rates`.
- Monetary amounts are stored as `text`/`string`, not `float`, to avoid floating-point rounding errors.
- The frontend types are generated from the database schema and live in `src/types/database.ts`.

### RPC functions called from the frontend

| Function | Purpose |
|---|---|
| `get_account_balances` | Returns `{ account_id, balance }[]` for all of the user's accounts |
| `create_transfer` | Creates a transfer record and adjusts both account balances atomically |
| `get_rate_for_date` | Returns the best available exchange rate on or before a given date |
| `insert_manual_rate` | Saves a user-supplied exchange rate |
| `mark_bill_paid` | Advances a bill's due date by one period |
| `get_daily_limit_status` | Returns today's spend, limit, alert threshold, timezone, and status |
| `set_daily_limit` | Creates or updates the user's daily limit record |
| `get_notification_preferences` | Returns bill reminder settings |
| `set_notification_preferences` | Saves bill reminder settings |

### Row Level Security
RLS is enabled on all tables. Every query filters by `user_id` on the frontend as well, acting as a defence-in-depth measure.

## State management

A single Zustand store (`src/store/authStore.ts`) holds the authenticated user, session, profile, and a loading flag. It is populated by `useAuthListener` (called once at the root of the app in `App.tsx`) via `supabase.auth.getSession()` and `supabase.auth.onAuthStateChange()`.

No other global state store exists. All feature data is fetched locally within each page component using `useEffect` and local `useState`.

## Cross-currency arithmetic

Received amounts for cross-currency transfers are calculated in `src/lib/finance.ts` using **BigInt arithmetic** to exactly mirror the rounding the database performs (rate rounded to 8 decimal places, result rounded to 2 decimal places). This ensures the confirmation screen always matches what gets saved.

## Routing

React Router v7, all client-side. Three route guard types:
- `ProtectedRoute` — requires a session and a completed profile; redirects to `/login` or `/onboarding` otherwise.
- `OnboardingRoute` — requires a session but allows an incomplete profile.
- `PublicRoute` — redirects authenticated users away from `/login` and `/register`.

## Build and tooling

- `tsc -b && vite build` — TypeScript check then Vite production bundle.
- `oxlint` for linting.
- Output goes to `finora/dist/`.
- `vercel.json` is present, indicating Vercel as the deployment target.

# FINORA

**Personal finance management for Africa and the diaspora.**

FINORA is a web application that lets individuals track their money across multiple accounts, currencies, and payment methods — from a single dashboard. It handles the financial complexity that many people in Africa actually live with: mobile money alongside bank accounts, income and expenses in different currencies, recurring bills, spending limits, and savings goals tracked in parallel.

---

## ⚠️ Important Access Information

FINORA requires email verification before you can sign in.

**When evaluating or testing the app, please follow these steps:**

1. Register an account on the sign-up page.
2. Check the inbox of the email address you used — a confirmation email will arrive from Supabase within a few seconds.
3. Click the **Confirm your email** link in that email.
4. Return to FINORA and sign in with your email and password.

If you sign in before confirming your email, you will see a message asking you to verify first. This is intentional — it is part of the authentication flow, not an error.

> **Tip:** If the confirmation email does not arrive within a minute, check your spam or junk folder.

---

## The problem it solves

Most personal finance apps are built around a single currency and a single account type. FINORA is built from the ground up for multi-currency, multi-account money management. A user in Lagos might hold a Naira bank account, a dollar savings account, and an M-Pesa wallet simultaneously. FINORA tracks all three, calculates correct balances across transfers between them, and reports totals in the user's chosen default currency.

**Target users:** Individuals in Africa and the African diaspora who manage money across multiple currencies, payment methods, or borders.

---

## Features

### Accounts
- Multiple accounts per user: bank, cash, mobile money, investment, and credit card.
- Each account holds its own currency, independent of the user's default reporting currency.
- Account balances are calculated by the database (opening balance + income − expenses − transfers out + transfers in), not by the frontend.
- Activity modal shows the full transaction and transfer history for any account.
- Accounts can be archived when no longer active.

### Transactions
- Income and expense transactions, each attached to an account.
- Transactions record both the amount in the user's chosen currency and the equivalent in the account's native currency. Where these differ, the exchange rate used is stored with the record.
- 15 expense categories and 8 income categories.
- Filtering and date range search.

### Transfers
- Move funds between any two of the user's accounts.
- Cross-currency transfers require an exchange rate. The app suggests the latest approved rate from the database and allows manual override.
- The confirmation screen computes the received amount using the same BigInt rounding logic as the database, so the preview always matches what gets saved.

### Budgets
- Weekly or monthly spending limits per category.
- Progress bars with "near limit" (≥ 80%) and "over budget" states.
- Spending is matched to the budget by category, currency, and date range.

### Savings Goals
- Named goals with a target amount, currency, optional deadline, colour, and emoji icon.
- Contributions are added manually; the goal marks itself complete when the saved amount reaches the target.
- Animated SVG progress ring on each goal card.

### Recurring Bills
- Bills with daily, weekly, monthly, or yearly frequency.
- Marking a bill paid advances the next due date by one period (handled in the database with correct month-end handling).
- Bills are grouped by status: overdue, due within 7 days, and upcoming.
- Configurable reminder preferences: how many days before a bill to send a heads-up, and whether to send overdue alerts. Settings are stored in the database and use the browser's detected timezone.

### Daily Spending Limit
- A configurable daily cap with a user-defined alert threshold (e.g. "warn me at 80%").
- Today's status (amount spent, remaining, percentage used) is computed by the database using the user's local timezone. Income and inter-account transfers are excluded from the daily total.
- If a transaction is in a currency with no exchange rate on file, it is excluded and a count of unconverted expenses is surfaced to the user.

### Analytics
- All-time income, expense, and net savings totals.
- 6-month monthly cash flow bar chart (income vs. expenses).
- All-time spending by category — donut chart, top 8 categories.
- Day-by-day spending line chart for the current month.

### Notifications
- In-app notification centre for budget alerts, bill reminders, goal milestones, and daily limit alerts.
- Notifications are created by the database; the frontend reads and marks them as read or deletes them.

### Authentication and Onboarding
- Email/password signup with email confirmation required.
- Password reset by email.
- A three-step guided onboarding flow: personal details → default currency → first account.

### Settings
- Update profile: full name, phone, country, default currency.
- Change password via email reset link.

---

## Technology stack

| Layer | Technology |
|---|---|
| Language | TypeScript ~7.0 |
| UI framework | React 19 |
| Build tool | Vite 8 |
| Routing | React Router v7 |
| Global state | Zustand v5 |
| Forms | React Hook Form v7 + Zod v4 |
| Charts | Recharts v3 |
| Icons | Lucide React |
| Styling | Tailwind CSS 3 (custom design system) |
| Backend / database | Supabase (PostgreSQL + Auth + RPC functions) |
| Deployment | Vercel |

---

## Project structure

```
finora/                          ← Git repository root
│
├── README.md                    ← this file
│
├── .kiro/
│   └── steering/
│       ├── product.md           ← product purpose, users, and features
│       ├── tech.md              ← full technology stack and architecture
│       └── structure.md        ← folder layout and coding conventions
│
└── finora/                      ← Vite + React application
    ├── .env.local               ← local environment variables (not committed)
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.ts
    ├── vercel.json              ← SPA rewrite rule for Vercel
    ├── tsconfig.json
    │
    └── src/
        ├── App.tsx              ← router root
        ├── main.tsx             ← ReactDOM entry point
        │
        ├── components/
        │   ├── layout/          ← AppLayout, AuthLayout, route guards, navigation
        │   └── ui/              ← Alert, Button, Input, Modal, Badge, Spinner, ...
        │
        ├── features/
        │   ├── auth/            ← LoginPage, RegisterPage, ForgotPasswordPage
        │   ├── onboarding/      ← OnboardingPage (3-step wizard)
        │   ├── dashboard/       ← DashboardPage, DailyLimitCard
        │   ├── accounts/        ← AccountsPage, AccountActivityModal
        │   ├── transactions/    ← TransactionsPage, TransfersPage
        │   ├── budgets/         ← BudgetsPage
        │   ├── goals/           ← GoalsPage
        │   ├── bills/           ← BillsPage
        │   ├── analytics/       ← AnalyticsPage
        │   ├── notifications/   ← NotificationsPage
        │   └── settings/        ← SettingsPage, DailyLimitPage
        │
        ├── hooks/
        │   └── useAuth.ts       ← session bootstrap and auth store accessor
        │
        ├── lib/
        │   ├── supabase.ts      ← Supabase client singleton
        │   ├── finance.ts       ← account balance and transfer helpers
        │   ├── bills.ts         ← bill and reminder preference helpers
        │   ├── dailyLimit.ts    ← daily limit status and save helpers
        │   ├── constants.ts     ← currencies, categories, account types, countries
        │   ├── dates.ts         ← date utilities
        │   └── utils.ts         ← cn(), formatCurrency(), formatDate(), and more
        │
        ├── store/
        │   └── authStore.ts     ← Zustand: user, session, profile, loading
        │
        └── types/
            ├── database.ts      ← full typed schema generated from Supabase
            └── index.ts         ← re-exports + app-level types
```

---

## Prerequisites

- [Node.js](https://nodejs.org/) 18 or later
- [npm](https://www.npmjs.com/) (included with Node.js)
- A [Supabase](https://supabase.com/) project with the FINORA schema applied

---

## Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd finora

# Install dependencies
cd finora
npm install
```

---

## Environment variables

Create a file at `finora/.env.local` (this file is gitignored and must never be committed):

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Replace the placeholders with the values from your Supabase project:

1. Open your project in the [Supabase dashboard](https://supabase.com/dashboard).
2. Go to **Project Settings → API**.
3. Copy **Project URL** → `VITE_SUPABASE_URL`.
4. Copy **Project API key → anon / public** → `VITE_SUPABASE_ANON_KEY`.

The `anon` key is safe to include in a frontend application. Do not use the `service_role` key here.

---

## Supabase setup

FINORA requires a PostgreSQL schema with the following tables and RPC functions. Apply your migration files to the Supabase project before running the app locally.

**Tables required:**
`profiles`, `accounts`, `transactions`, `transfers`, `budgets`, `savings_goals`, `recurring_bills`, `daily_limits`, `notifications`, `exchange_rates`

**RPC functions required:**
`get_account_balances`, `create_transfer`, `get_rate_for_date`, `insert_manual_rate`, `mark_bill_paid`, `get_daily_limit_status`, `set_daily_limit`, `get_notification_preferences`, `set_notification_preferences`

**Authentication:**
Email confirmation is enabled. Users must verify their email address before they can sign in. This setting is configured in the Supabase dashboard under **Authentication → Settings**.

**Row Level Security:**
RLS must be enabled on all tables. Each policy should restrict data access to the authenticated user's own rows.

---

## Local development

```bash
# From the finora/ application directory
cd finora
npm run dev
```

The dev server starts at `http://localhost:5173` by default.

---

## Build

```bash
# From the finora/ application directory
cd finora
npm run build
```

This runs `tsc -b` (TypeScript type check) followed by `vite build`. Output is written to `finora/dist/`.

To preview the production build locally:

```bash
npm run preview
```

---

## Deployment

FINORA is configured for deployment on [Vercel](https://vercel.com/).

The `finora/vercel.json` file contains a catch-all rewrite rule that directs all routes to `index.html`, which is required for a React single-page application:

```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

**To deploy:**

1. Push the repository to GitHub (or another Git provider).
2. Import the project in the Vercel dashboard.
3. Set the **Root Directory** to `finora` (the application subfolder).
4. Add the two environment variables (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`) in **Project Settings → Environment Variables**.
5. Deploy. Vercel will run `npm run build` automatically.

---

## Linting

```bash
cd finora
npm run lint
```

The project uses [oxlint](https://oxc.rs/docs/guide/usage/linter) for fast linting. Configuration is in `finora/.oxlintrc.json`.

---

## Acknowledgements

Built for the **Kiro Hackathon** using [Kiro](https://kiro.dev), Amazon's AI-powered IDE. The authentication bug fixes, `.kiro/steering` documentation, and this README were produced with Kiro's agentic assistance during the hackathon.

Supabase provided the backend infrastructure. Recharts powered the analytics visualisations. Lucide React supplied the icon set. Tailwind CSS handled the styling system.

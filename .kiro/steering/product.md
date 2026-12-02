# FINORA — Product

## What it is

FINORA is a personal finance management web app built for the Kiro hackathon. It lets individuals track their money across multiple accounts, record income and expenses, manage budgets, track savings goals, monitor recurring bills, and review analytics — all from a single dashboard.

## Target users

The primary audience is individuals in Africa and the diaspora who manage money across multiple currencies, payment methods, and account types (bank accounts, mobile money, cash, credit). The currency list and country selector reflect this directly: Nigerian Naira, Ghanaian Cedi, Kenyan Shilling, and twelve other African currencies appear before major international currencies.

## Core features

### Authentication and onboarding
- Email/password signup via Supabase Auth, with email confirmation required.
- A three-step onboarding flow collects the user's full name, country, default currency, and first account before they reach the dashboard.
- Password reset via Supabase's magic-link flow.

### Dashboard
- Net worth summary (sum of all account balances).
- Month-to-date income and expenses.
- 6-month cash flow area chart (income vs. expenses).
- Monthly spending breakdown by category (donut chart).
- Recent transactions list.
- Daily spending limit card (see below).

### Accounts
- Multiple accounts per user: bank, cash, mobile money, investment, credit.
- Each account has its own currency (independent of the user's default currency).
- Account balances are computed by the database via a `get_account_balances` RPC function (opening balance + income − expenses − transfers out + transfers in), not by the frontend.
- Accounts can be archived.
- Activity modal shows the transaction history for a selected account.

### Transactions
- Income and expense transactions, each attached to an account.
- Transactions are recorded in both the user's chosen amount/currency and the account's native currency. Where these differ, an exchange rate is stored with the record.
- 15 expense categories and 8 income categories.
- Filtering and date range search.

### Transfers
- Move money between two of the user's own accounts.
- Cross-currency transfers require an exchange rate. The app suggests the latest approved rate from the database and lets the user override it.
- The received amount preview uses the same BigInt rounding logic as the database function so the confirmation screen always shows the exact number that will be saved.

### Budgets
- Weekly or monthly spending limits per category.
- Progress bars with "near limit" (≥80%) and "over budget" states.
- Budget spending is calculated by matching transactions to the budget's category, currency, and date range.

### Savings goals
- Named goals with a target amount, currency, optional target date, colour, and emoji icon.
- Contributions are added manually; the goal marks itself complete when `current_amount ≥ target_amount`.
- Animated SVG progress ring per goal.

### Recurring bills
- Bills with daily, weekly, monthly, or yearly frequency.
- Marking a bill paid advances the due date by one period (handled in the database via `mark_bill_paid` RPC).
- Bill reminder preferences (days before due, overdue alerts, timezone) are saved to the database via `set_notification_preferences`.

### Daily spending limit
- A configurable daily cap with a user-defined alert threshold (e.g. "warn me at 80%").
- Status is calculated by the database (`get_daily_limit_status`), which uses the user's local timezone and excludes income and inter-account transfers from the daily spend total.
- Notifications are created by the database when the threshold or limit is crossed.

### Analytics
- All-time income, expense, and net savings totals.
- 6-month monthly cash flow bar chart.
- All-time spending by category (donut chart, top 8 categories).
- Day-by-day spending line chart for the current month.

### Notifications
- In-app notification centre for budget alerts, bill reminders, goal milestones, and daily limit alerts.
- Notifications are created by the database; the frontend reads and marks them as read.

### Settings
- Update profile (name, country, default currency, phone).
- Daily limit configuration (linked from the dashboard card).

## Design language

Warm cream and orange ("peach") palette. Poppins font throughout. Rounded cards with subtle shadows. Mobile-first responsive layout with a bottom navigation bar on small screens and a sidebar on larger ones.

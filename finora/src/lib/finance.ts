import { supabase } from '@/lib/supabase'

// ── Typed wrappers around FINORA's database functions ────────────────────────
// The app's generated Database type doesn't describe the new functions yet, so
// the raw `rpc` call is typed here once, and the rest of the app gets
// properly-typed functions.

type RpcResult = { data: unknown; error: { message: string } | null }
type RpcClient = {
  rpc: (fn: string, args?: Record<string, unknown>) => PromiseLike<RpcResult>
}

async function callRpc(fn: string, args?: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await (supabase as unknown as RpcClient).rpc(fn, args)
  if (error) throw new Error(error.message)
  return data
}

// ── Balances ─────────────────────────────────────────────────────────────────
// One source of truth, calculated by the database:
// opening balance + income − expenses − transfers out + transfers in.

export async function getAccountBalances(): Promise<Record<string, number>> {
  const data = await callRpc('get_account_balances')
  const rows = (data ?? []) as { account_id: string; balance: number | string }[]
  const map: Record<string, number> = {}
  for (const r of rows) map[r.account_id] = Number(r.balance)
  return map
}

// ── Transfers ────────────────────────────────────────────────────────────────

export interface CreateTransferInput {
  fromAccountId: string
  toAccountId:   string
  amount:        string          // e.g. "1500.50"
  rate?:         string | null   // only for cross-currency transfers
  note?:         string | null
  date:          string          // YYYY-MM-DD
}

export async function createTransfer(input: CreateTransferInput): Promise<string> {
  const data = await callRpc('create_transfer', {
    p_from_account_id: input.fromAccountId,
    p_to_account_id:   input.toAccountId,
    p_from_amount:     Number(input.amount),
    p_rate:            input.rate ? Number(input.rate) : null,
    p_note:            input.note ?? null,
    p_date:            input.date,
  })
  return data as string
}

// Latest approved (or the user's own manual) rate on or before `date`, or null.
export async function getSuggestedRate(
  fromCurrency: string,
  toCurrency: string,
  date: string
): Promise<number | null> {
  const data = await callRpc('get_rate_for_date', {
    p_from_currency: fromCurrency,
    p_to_currency:   toCurrency,
    p_date:          date,
  })
  return data === null || data === undefined ? null : Number(data)
}

// ── Received amount for cross-currency transfers ─────────────────────────────
// Mirrors the database exactly so the confirmation screen shows the SAME number
// that will be saved: rate rounded to 8 decimals, result rounded to 2 decimals.
// Uses whole-number (BigInt) arithmetic to avoid floating-point drift.

export function computeReceivedAmount(amount: number, rate: number): number {
  if (!isFinite(amount) || !isFinite(rate) || amount <= 0 || rate <= 0) return 0
  const cents    = BigInt(Math.round(amount * 100))
  const rateInt  = BigInt(Math.round(rate * 1e8))
  const product  = cents * rateInt                      // units of 1e-10
  const toCents  = (product + BigInt(50_000_000)) / BigInt(100_000_000)  // round half up
  return Number(toCents) / 100
}
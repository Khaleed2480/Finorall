import { supabase } from '@/lib/supabase'

// ── Typed wrappers around the daily-limit database functions ─────────────────

type RpcResult = { data: unknown; error: { message: string } | null }
type RpcClient = {
  rpc: (fn: string, args?: Record<string, unknown>) => PromiseLike<RpcResult>
}

async function callRpc(fn: string, args?: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await (supabase as unknown as RpcClient).rpc(fn, args)
  if (error) throw new Error(error.message)
  return data
}

export interface DailyLimitStatus {
  hasLimit:         boolean
  isActive:         boolean
  limitAmount:      number
  currency:         string
  alertAtPercent:   number
  timeZone:         string   // the timezone the database is using for "today"
  localDate:        string   // today's date (YYYY-MM-DD) in that timezone
  spent:            number   // expenses today, in the limit currency
  remaining:        number   // negative when over the limit
  usedPercent:      number
  unconvertedCount: number   // expenses that could not be converted (no rate on file)
}

interface StatusRow {
  has_limit:         boolean
  is_active:         boolean | null
  limit_amount:      number | string | null
  currency:          string | null
  alert_at_percent:  number | null
  time_zone:         string
  local_date:        string
  spent:             number | string | null
  remaining:         number | string | null
  used_percent:      number | string | null
  unconverted_count: number | null
}

export async function getDailyLimitStatus(): Promise<DailyLimitStatus> {
  const data = await callRpc('get_daily_limit_status')
  const row = ((data ?? []) as StatusRow[])[0]
  if (!row) throw new Error('Could not load your daily limit')

  return {
    hasLimit:         row.has_limit,
    isActive:         !!row.is_active,
    limitAmount:      Number(row.limit_amount ?? 0),
    currency:         row.currency ?? '',
    alertAtPercent:   Number(row.alert_at_percent ?? 80),
    timeZone:         row.time_zone,
    localDate:        row.local_date,
    spent:            Number(row.spent ?? 0),
    remaining:        Number(row.remaining ?? 0),
    usedPercent:      Number(row.used_percent ?? 0),
    unconvertedCount: Number(row.unconverted_count ?? 0),
  }
}

export function getBrowserTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null
  } catch {
    return null
  }
}

export interface SaveDailyLimitInput {
  limitAmount:    string
  currency:       string
  alertAtPercent: number
  isActive:       boolean
}

export async function saveDailyLimit(input: SaveDailyLimitInput): Promise<void> {
  await callRpc('set_daily_limit', {
    p_limit_amount:      Number(input.limitAmount),
    p_currency:          input.currency,
    p_alert_at_percent:  input.alertAtPercent,
    p_is_active:         input.isActive,
    p_timezone:          getBrowserTimeZone(),
  })
}
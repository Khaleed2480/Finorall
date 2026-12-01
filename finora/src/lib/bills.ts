import { supabase } from '@/lib/supabase'

// ── Typed wrappers around the bill-related database functions ────────────────

type RpcResult = { data: unknown; error: { message: string } | null }
type RpcClient = {
  rpc: (fn: string, args?: Record<string, unknown>) => PromiseLike<RpcResult>
}

async function callRpc(fn: string, args?: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await (supabase as unknown as RpcClient).rpc(fn, args)
  if (error) throw new Error(error.message)
  return data
}

// ── Mark a bill as paid ──────────────────────────────────────────────────────
// The database moves the due date forward by one period (daily / weekly /
// monthly / yearly) with correct month-end handling, and returns the new date.

export async function markBillPaid(billId: string): Promise<string> {
  const data = await callRpc('mark_bill_paid', { p_bill_id: billId })
  return String(data)
}

// ── Reminder preferences ─────────────────────────────────────────────────────

export interface NotificationPreferences {
  billRemindersEnabled:     boolean
  billRemindDaysBefore:     number
  billOverdueAlertsEnabled: boolean
  timeZone:                 string
}

interface PrefsRow {
  bill_reminders_enabled:      boolean
  bill_remind_days_before:     number
  bill_overdue_alerts_enabled: boolean
  time_zone:                   string
}

export async function getNotificationPreferences(): Promise<NotificationPreferences> {
  const data = await callRpc('get_notification_preferences')
  const row = ((data ?? []) as PrefsRow[])[0]
  if (!row) throw new Error('Could not load reminder settings')
  return {
    billRemindersEnabled:     row.bill_reminders_enabled,
    billRemindDaysBefore:     Number(row.bill_remind_days_before),
    billOverdueAlertsEnabled: row.bill_overdue_alerts_enabled,
    timeZone:                 row.time_zone,
  }
}

export interface SaveNotificationPreferencesInput {
  billRemindersEnabled:     boolean
  billRemindDaysBefore:     number
  billOverdueAlertsEnabled: boolean
}

function getBrowserTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null
  } catch {
    return null
  }
}

export async function saveNotificationPreferences(
  input: SaveNotificationPreferencesInput
): Promise<void> {
  await callRpc('set_notification_preferences', {
    p_bill_reminders_enabled:      input.billRemindersEnabled,
    p_bill_remind_days_before:     input.billRemindDaysBefore,
    p_bill_overdue_alerts_enabled: input.billOverdueAlertsEnabled,
    p_timezone:                    getBrowserTimeZone(),
  })
}
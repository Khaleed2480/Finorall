// ── Date helpers ─────────────────────────────────────────────────────────────
// `new Date().toISOString()` always gives the UTC date, which can be "yesterday"
// or "tomorrow" for the user. This returns the calendar date (YYYY-MM-DD) as the
// user actually sees it. Pass an IANA timezone (e.g. 'Africa/Lagos') to force one;
// otherwise the browser's own timezone is used.

export function todayISO(timeZone?: string, now: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year:  'numeric',
      month: '2-digit',
      day:   '2-digit',
    }).format(now)
  } catch {
    // Invalid timezone string: fall back to the browser's timezone
    return new Intl.DateTimeFormat('en-CA', {
      year:  'numeric',
      month: '2-digit',
      day:   '2-digit',
    }).format(now)
  }
}
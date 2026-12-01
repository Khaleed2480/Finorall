// Re-export database types
export * from './database'

// ── App-level types ──────────────────────────────────────────────────────────

export interface SelectOption {
  value: string
  label: string
}

export interface CurrencyInfo {
  code: string
  name: string
  symbol: string
}

export interface ApiError {
  message: string
  code?: string
}

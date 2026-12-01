import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { SUPPORTED_CURRENCIES } from './constants'

// ── Class name helper ────────────────────────────────────────────────────────

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ── Currency formatting ──────────────────────────────────────────────────────

export function formatCurrency(
  amount: number | string,
  currencyCode: string,
  options?: { compact?: boolean }
): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount

  if (isNaN(num)) return '—'

  const currency = SUPPORTED_CURRENCIES.find(c => c.code === currencyCode)
  const symbol = currency?.symbol ?? currencyCode

  if (options?.compact && Math.abs(num) >= 1_000_000) {
    return `${symbol}${(num / 1_000_000).toFixed(1)}M`
  }
  if (options?.compact && Math.abs(num) >= 1_000) {
    return `${symbol}${(num / 1_000).toFixed(1)}K`
  }

  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num).replace(/^/, symbol)
}

// ── Date formatting ──────────────────────────────────────────────────────────

export function formatDate(date: string | Date, style: 'short' | 'medium' | 'long' = 'medium'): string {
  const d = typeof date === 'string' ? new Date(date) : date

  if (style === 'short') {
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
  }
  if (style === 'long') {
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  }
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function formatRelativeTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours   = Math.floor(minutes / 60)
  const days    = Math.floor(hours / 24)

  if (seconds < 60)  return 'Just now'
  if (minutes < 60)  return `${minutes}m ago`
  if (hours < 24)    return `${hours}h ago`
  if (days < 7)      return `${days}d ago`
  return formatDate(d, 'short')
}

// ── Number helpers ───────────────────────────────────────────────────────────

export function roundTo(value: number, decimals: number): number {
  return Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals)
}

export function parseAmount(value: string): number {
  return parseFloat(value.replace(/[^0-9.-]/g, ''))
}

// ── String helpers ───────────────────────────────────────────────────────────

export function initials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function truncate(str: string, length: number): string {
  return str.length > length ? str.slice(0, length) + '…' : str
}

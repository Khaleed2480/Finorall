// ── Supported currencies ─────────────────────────────────────────────────────

export const SUPPORTED_CURRENCIES = [
  { code: 'NGN', name: 'Nigerian Naira',        symbol: '₦' },
  { code: 'GHS', name: 'Ghanaian Cedi',         symbol: 'GH₵' },
  { code: 'KES', name: 'Kenyan Shilling',       symbol: 'KSh' },
  { code: 'ZAR', name: 'South African Rand',    symbol: 'R' },
  { code: 'UGX', name: 'Ugandan Shilling',      symbol: 'USh' },
  { code: 'TZS', name: 'Tanzanian Shilling',    symbol: 'TSh' },
  { code: 'RWF', name: 'Rwandan Franc',         symbol: 'RF' },
  { code: 'ETB', name: 'Ethiopian Birr',        symbol: 'Br' },
  { code: 'MAD', name: 'Moroccan Dirham',       symbol: 'MAD' },
  { code: 'EGP', name: 'Egyptian Pound',        symbol: 'E£' },
  { code: 'XOF', name: 'West African CFA',      symbol: 'CFA' },
  { code: 'XAF', name: 'Central African CFA',   symbol: 'FCFA' },
  { code: 'USD', name: 'US Dollar',             symbol: '$' },
  { code: 'EUR', name: 'Euro',                  symbol: '€' },
  { code: 'GBP', name: 'British Pound',         symbol: '£' },
  { code: 'CAD', name: 'Canadian Dollar',       symbol: 'CA$' },
  { code: 'AUD', name: 'Australian Dollar',     symbol: 'A$' },
  { code: 'JPY', name: 'Japanese Yen',          symbol: '¥' },
  { code: 'CNY', name: 'Chinese Yuan',          symbol: '¥' },
  { code: 'INR', name: 'Indian Rupee',          symbol: '₹' },
  { code: 'CHF', name: 'Swiss Franc',           symbol: 'CHF' },
  { code: 'AED', name: 'UAE Dirham',            symbol: 'AED' },
  { code: 'SAR', name: 'Saudi Riyal',           symbol: 'SAR' },
  { code: 'BRL', name: 'Brazilian Real',        symbol: 'R$' },
  { code: 'MXN', name: 'Mexican Peso',          symbol: 'MX$' },
  { code: 'SGD', name: 'Singapore Dollar',      symbol: 'S$' },
  { code: 'HKD', name: 'Hong Kong Dollar',      symbol: 'HK$' },
]

// ── Transaction categories ───────────────────────────────────────────────────

export const EXPENSE_CATEGORIES = [
  'Food & Dining',
  'Transport',
  'Housing & Rent',
  'Utilities',
  'Healthcare',
  'Education',
  'Shopping',
  'Entertainment',
  'Travel',
  'Personal Care',
  'Insurance',
  'Subscriptions',
  'Gifts & Donations',
  'Business',
  'Other',
]

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Business',
  'Investment',
  'Rental Income',
  'Gift',
  'Refund',
  'Other',
]

// ── Account types ────────────────────────────────────────────────────────────

export const ACCOUNT_TYPES = [
  { value: 'bank',         label: 'Bank Account' },
  { value: 'cash',         label: 'Cash' },
  { value: 'mobile_money', label: 'Mobile Money' },
  { value: 'investment',   label: 'Investment' },
  { value: 'credit',       label: 'Credit Card' },
] as const

// ── African countries ────────────────────────────────────────────────────────

export const AFRICAN_COUNTRIES = [
  { code: 'NG', name: 'Nigeria',       currency: 'NGN' },
  { code: 'GH', name: 'Ghana',         currency: 'GHS' },
  { code: 'KE', name: 'Kenya',         currency: 'KES' },
  { code: 'ZA', name: 'South Africa',  currency: 'ZAR' },
  { code: 'UG', name: 'Uganda',        currency: 'UGX' },
  { code: 'TZ', name: 'Tanzania',      currency: 'TZS' },
  { code: 'RW', name: 'Rwanda',        currency: 'RWF' },
  { code: 'ET', name: 'Ethiopia',      currency: 'ETB' },
  { code: 'MA', name: 'Morocco',       currency: 'MAD' },
  { code: 'EG', name: 'Egypt',         currency: 'EGP' },
  { code: 'SN', name: 'Senegal',       currency: 'XOF' },
  { code: 'CI', name: "Côte d'Ivoire", currency: 'XOF' },
  { code: 'CM', name: 'Cameroon',      currency: 'XAF' },
]

export const OTHER_COUNTRIES = [
  { code: 'US', name: 'United States', currency: 'USD' },
  { code: 'GB', name: 'United Kingdom', currency: 'GBP' },
  { code: 'CA', name: 'Canada',        currency: 'CAD' },
  { code: 'AU', name: 'Australia',     currency: 'AUD' },
  { code: 'DE', name: 'Germany',       currency: 'EUR' },
  { code: 'FR', name: 'France',        currency: 'EUR' },
  { code: 'IN', name: 'India',         currency: 'INR' },
  { code: 'AE', name: 'UAE',           currency: 'AED' },
]

export const ALL_COUNTRIES = [...AFRICAN_COUNTRIES, ...OTHER_COUNTRIES]

// ── App constants ────────────────────────────────────────────────────────────

export const STALE_RATE_HOURS = 24
export const ROUNDING_PRECISION = 4
export const TRANSFER_TOLERANCE = 0.01

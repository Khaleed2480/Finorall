import { useEffect, useRef, useState, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Plus, ArrowRight, Trash2, ArrowLeftRight, ArrowLeft, X, SlidersHorizontal,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { formatCurrency, formatDate, cn } from '@/lib/utils'
import type { Account, Transfer } from '@/types'
import Button       from '@/components/ui/Button'
import Input        from '@/components/ui/Input'
import Modal        from '@/components/ui/Modal'
import Alert        from '@/components/ui/Alert'
import ConfirmModal from '@/components/ui/ConfirmModal'

// ── Database access (this page calls Supabase RPC functions directly) ─────────
// Your generated Database type doesn't describe the SQL functions, so a bare
// supabase.rpc(...) call would not type-check. This one small cast fixes that
// without touching any other file.

type RpcResponse = { data: unknown; error: { message: string } | null }
type RpcClient = {
  rpc: (fn: string, args?: Record<string, unknown>) => PromiseLike<RpcResponse>
}

async function callRpc(fn: string, args?: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await (supabase as unknown as RpcClient).rpc(fn, args)
  if (error) throw new Error(error.message)
  return data
}

// All account balances, calculated by the database:
// opening balance + income − expenses − transfers out + transfers in.
async function getAccountBalances(): Promise<Record<string, number>> {
  const data = await callRpc('get_account_balances')
  const rows = (data ?? []) as { account_id: string; balance: number | string }[]
  const map: Record<string, number> = {}
  for (const r of rows) map[r.account_id] = Number(r.balance)
  return map
}

// Latest approved (or your own manual) exchange rate on or before `date`, or null.
async function getSuggestedRate(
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

// Received amount for cross-currency transfers. Mirrors the database exactly
// (rate rounded to 8 decimals, result rounded to 2) so the confirmation screen
// shows the SAME number that will be saved. Whole-number (BigInt) maths avoids
// floating-point drift.
function computeReceivedAmount(amount: number, rate: number): number {
  if (!isFinite(amount) || !isFinite(rate) || amount <= 0 || rate <= 0) return 0
  const cents   = BigInt(Math.round(amount * 100))
  const rateInt = BigInt(Math.round(rate * 1e8))
  const product = cents * rateInt                                        // units of 1e-10
  const toCents = (product + BigInt(50_000_000)) / BigInt(100_000_000)   // round half up
  return Number(toCents) / 100
}

// Today's calendar date (YYYY-MM-DD) as the user sees it. new Date().toISOString()
// is the UTC date, which can be "yesterday" or "tomorrow" for the user.
function todayISO(): string {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date())
}

const PAGE_SIZE = 50

const selectClass =
  'w-full rounded-xl border border-dark-100 bg-white px-4 py-2.5 text-sm text-dark-800 focus:outline-none focus:ring-2 focus:ring-peach-500'

// ── Form schema ───────────────────────────────────────────────────────────────

const schema = z.object({
  from_account_id: z.string().min(1, 'Select a source account'),
  to_account_id:   z.string().min(1, 'Select a destination account'),
  amount:          z.string().min(1, 'Enter an amount'),
  rate:            z.string().optional(),
  date:            z.string().min(1, 'Select a date'),
  note:            z.string().max(200, 'Keep the description under 200 characters').optional(),
}).refine(
  d => !d.from_account_id || d.from_account_id !== d.to_account_id,
  { message: 'Source and destination must be different accounts', path: ['to_account_id'] }
)

type FormData = z.infer<typeof schema>

interface Draft {
  from:      Account
  to:        Account
  amount:    number
  amountStr: string
  rateStr:   string | null
  received:  number
  date:      string
  note:      string
}

// ── New transfer flow (form → review → confirm) ───────────────────────────────

interface TransferFlowProps {
  accounts:    Account[]
  balances:    Record<string, number>
  initialFrom: string
  initialTo:   string
  onSuccess:   (message: string) => void
  onCancel:    () => void
}

function TransferFlow({
  accounts, balances, initialFrom, initialTo, onSuccess, onCancel,
}: TransferFlowProps) {
  const [step,       setStep]       = useState<'form' | 'review'>('form')
  const [draft,      setDraft]      = useState<Draft | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error,      setError]      = useState('')
  const [rateHint,   setRateHint]   = useState('')
  const rateTouched = useRef(false)

  const activeAccounts = accounts.filter(a => !a.is_archived)
  // Credit cards can receive money (paying off the card) but can't send it
  const sourceAccounts = activeAccounts.filter(a => a.type !== 'credit')

  const safeFrom = sourceAccounts.some(a => a.id === initialFrom) ? initialFrom : ''
  const safeTo   = activeAccounts.some(a => a.id === initialTo) && initialTo !== safeFrom ? initialTo : ''

  const {
    register, handleSubmit, watch, setValue, setError: setFieldError,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      from_account_id: safeFrom,
      to_account_id:   safeTo,
      amount:          '',
      rate:            '',
      date:            todayISO(),
      note:            '',
    },
  })

  const fromId   = watch('from_account_id')
  const toId     = watch('to_account_id')
  const amount   = watch('amount')
  const rate     = watch('rate')
  const date     = watch('date')

  const fromAcc = accounts.find(a => a.id === fromId)
  const toAcc   = accounts.find(a => a.id === toId)
  const isCross = !!fromAcc && !!toAcc && fromAcc.currency !== toAcc.currency
  const available = fromAcc ? balances[fromAcc.id] : undefined

  const amountNum = parseFloat(amount)
  const rateNum   = parseFloat(rate ?? '')
  const receivedPreview = isCross ? computeReceivedAmount(amountNum, rateNum) : amountNum

  // Cross-currency: suggest a rate from the exchange_rates table (editable)
  useEffect(() => {
    if (!isCross || !fromAcc || !toAcc || !date) {
      setRateHint('')
      return
    }
    let cancelled = false
    rateTouched.current = false
    setRateHint('Looking up a rate…')
    getSuggestedRate(fromAcc.currency, toAcc.currency, date)
      .then(r => {
        if (cancelled) return
        if (r && r > 0) {
          if (!rateTouched.current) setValue('rate', String(r))
          setRateHint(`Suggested from our rate table (1 ${fromAcc.currency} = ${r} ${toAcc.currency}). You can edit it.`)
        } else {
          setRateHint(`No rate on file for ${fromAcc.currency} → ${toAcc.currency}. Enter the rate you were given.`)
        }
      })
      .catch(() => {
        if (!cancelled) setRateHint('Could not load a suggested rate. Enter it manually.')
      })
    return () => { cancelled = true }
  }, [isCross, fromAcc?.id, toAcc?.id, date]) // eslint-disable-line react-hooks/exhaustive-deps

  function onReview(data: FormData) {
    setError('')
    if (!fromAcc || !toAcc) {
      setError('Account not found')
      return
    }

    if (!/^\d+(\.\d{1,2})?$/.test(data.amount.trim())) {
      setFieldError('amount', { message: 'Enter a valid amount with up to 2 decimal places' })
      return
    }
    const amt = parseFloat(data.amount)
    if (!(amt > 0)) {
      setFieldError('amount', { message: 'Amount must be greater than zero' })
      return
    }
    if (available !== undefined && amt > available) {
      setFieldError('amount', {
        message: `Not enough balance. Available: ${formatCurrency(available, fromAcc.currency)}`,
      })
      return
    }

    let received = amt
    let rateStr: string | null = null
    if (fromAcc.currency !== toAcc.currency) {
      const r = parseFloat(data.rate ?? '')
      if (!(r > 0)) {
        setFieldError('rate', { message: 'Enter a valid exchange rate' })
        return
      }
      received = computeReceivedAmount(amt, r)
      if (!(received > 0)) {
        setFieldError('rate', { message: 'The received amount rounds to zero. Check the rate.' })
        return
      }
      rateStr = data.rate!.trim()
    }

    setDraft({
      from: fromAcc, to: toAcc,
      amount: amt, amountStr: data.amount.trim(),
      rateStr, received,
      date: data.date,
      note: (data.note ?? '').trim(),
    })
    setStep('review')
  }

  async function onConfirm() {
    if (!draft) return
    setSubmitting(true)
    setError('')
    try {
      // ONE call to the secure database function. It validates ownership, amount,
      // balance, archived accounts and credit-card sources, then saves the transfer
      // atomically. There is no direct insert into the transfers table.
      const { data: newTransferId, error: rpcError } =
        await (supabase as unknown as RpcClient).rpc('create_transfer', {
          p_from_account_id: draft.from.id,                                // uuid
          p_to_account_id:   draft.to.id,                                  // uuid
          p_from_amount:     Number(draft.amountStr),                      // numeric
          p_rate:            draft.rateStr ? Number(draft.rateStr) : null, // numeric (cross-currency only)
          p_note:            draft.note || null,                           // text
          p_date:            draft.date,                                   // date (YYYY-MM-DD)
        })

      if (rpcError) throw new Error(rpcError.message)
      if (!newTransferId) throw new Error('The transfer was not created. Please try again.')

      onSuccess(
        `Transferred ${formatCurrency(draft.amount, draft.from.currency)} ` +
        `from ${draft.from.name} to ${draft.to.name}`
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Transfer failed. Please try again.')
      setSubmitting(false)
    }
  }

  // ── Review step ─────────────────────────────────────────────────────────────
  if (step === 'review' && draft) {
    const sourceAfter = (balances[draft.from.id] ?? 0) - draft.amount
    const destAfter   = (balances[draft.to.id] ?? 0) + draft.received
    const cross       = draft.from.currency !== draft.to.currency

    return (
      <div className="space-y-4 animate-fade-in">
        {error && <Alert type="error" message={error} />}

        <p className="text-sm text-dark-500">
          Please review the details. Nothing is moved until you confirm.
        </p>

        <div className="bg-cream-50 border border-cream-200 rounded-2xl p-4 space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-xs text-dark-400">From</p>
              <p className="text-sm font-bold text-dark-800 truncate">{draft.from.name}</p>
            </div>
            <ArrowRight className="w-4 h-4 text-peach-500 shrink-0" />
            <div className="flex-1 min-w-0 text-right">
              <p className="text-xs text-dark-400">To</p>
              <p className="text-sm font-bold text-dark-800 truncate">{draft.to.name}</p>
            </div>
          </div>

          <div className="border-t border-cream-200 pt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-dark-400">You send</span>
              <span className="font-bold text-dark-800">
                {formatCurrency(draft.amount, draft.from.currency)}
              </span>
            </div>
            {cross && (
              <>
                <div className="flex justify-between">
                  <span className="text-dark-400">Exchange rate</span>
                  <span className="font-medium text-dark-700">
                    1 {draft.from.currency} = {draft.rateStr} {draft.to.currency}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-dark-400">They receive</span>
                  <span className="font-bold text-dark-800">
                    {formatCurrency(draft.received, draft.to.currency)}
                  </span>
                </div>
              </>
            )}
            <div className="flex justify-between">
              <span className="text-dark-400">Date</span>
              <span className="font-medium text-dark-700">{formatDate(draft.date, 'long')}</span>
            </div>
            {draft.note && (
              <div className="flex justify-between gap-4">
                <span className="text-dark-400 shrink-0">Description</span>
                <span className="font-medium text-dark-700 text-right break-words min-w-0">
                  {draft.note}
                </span>
              </div>
            )}
          </div>

          <div className="border-t border-cream-200 pt-3 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-dark-400">{draft.from.name} after transfer</span>
              <span className="font-semibold text-dark-700">
                {formatCurrency(sourceAfter, draft.from.currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-dark-400">{draft.to.name} after transfer</span>
              <span className="font-semibold text-dark-700">
                {formatCurrency(destAfter, draft.to.currency)}
              </span>
            </div>
          </div>
        </div>

        <p className="text-xs text-dark-400">
          Transfers between your own accounts are not counted as income or spending.
        </p>

        <div className="flex gap-3 pt-1">
          <Button
            type="button" variant="secondary" className="flex-1"
            onClick={() => { setStep('form'); setError('') }}
            disabled={submitting}
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
          <Button type="button" className="flex-1" loading={submitting} onClick={onConfirm}>
            Confirm transfer
          </Button>
        </div>
      </div>
    )
  }

  // ── Form step ───────────────────────────────────────────────────────────────
  if (sourceAccounts.length === 0 || activeAccounts.length < 2) {
    return (
      <div className="space-y-4">
        <Alert
          type="info"
          message="You need at least two active accounts to make a transfer (and the source can't be a credit card)."
        />
        <Button type="button" variant="secondary" fullWidth onClick={onCancel}>Close</Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onReview)} className="space-y-4 animate-fade-in" noValidate>
      {error && <Alert type="error" message={error} />}

      {/* From */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-dark-700">From account</label>
        <select {...register('from_account_id')} className={selectClass}>
          <option value="">Select account</option>
          {sourceAccounts.map(a => (
            <option key={a.id} value={a.id}>{a.name} ({a.currency})</option>
          ))}
        </select>
        {errors.from_account_id && (
          <p className="text-xs text-danger-500">{errors.from_account_id.message}</p>
        )}
        {fromAcc && (
          <p className="text-xs text-dark-400">
            Available balance:{' '}
            <span className="font-semibold text-dark-700">
              {available !== undefined
                ? formatCurrency(available, fromAcc.currency)
                : 'unavailable'}
            </span>
          </p>
        )}
      </div>

      {/* To */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-dark-700">To account</label>
        <select {...register('to_account_id')} className={selectClass}>
          <option value="">Select account</option>
          {activeAccounts.filter(a => a.id !== fromId).map(a => (
            <option key={a.id} value={a.id}>{a.name} ({a.currency})</option>
          ))}
        </select>
        {errors.to_account_id && (
          <p className="text-xs text-danger-500">{errors.to_account_id.message}</p>
        )}
      </div>

      {/* Amount */}
      <Input
        label={`Amount${fromAcc ? ` (${fromAcc.currency})` : ''}`}
        type="number"
        inputMode="decimal"
        step="0.01"
        min="0"
        placeholder="0.00"
        error={errors.amount?.message}
        {...register('amount')}
      />

      {/* Cross-currency */}
      {isCross && fromAcc && toAcc && (
        <div className="bg-warning-50 border border-warning-100 rounded-xl p-4 space-y-3 animate-fade-in">
          <p className="text-xs text-warning-600 font-medium">
            Cross-currency transfer: {fromAcc.currency} → {toAcc.currency}
          </p>
          <Input
            label={`Exchange rate (1 ${fromAcc.currency} = ? ${toAcc.currency})`}
            type="number"
            inputMode="decimal"
            step="any"
            min="0"
            placeholder="0.00000000"
            hint={rateHint}
            error={errors.rate?.message}
            {...register('rate', {
              onChange: () => { rateTouched.current = true },
            })}
          />
          <p className="text-sm text-dark-600">
            They receive:{' '}
            <span className="font-bold text-dark-800">
              {receivedPreview > 0
                ? formatCurrency(receivedPreview, toAcc.currency)
                : '—'}
            </span>
          </p>
        </div>
      )}

      <Input
        label="Date"
        type="date"
        error={errors.date?.message}
        {...register('date')}
      />

      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-dark-700">
          Description <span className="text-dark-400 font-normal">(optional)</span>
        </label>
        <textarea
          {...register('note')}
          rows={2}
          maxLength={200}
          placeholder="e.g. Moving savings"
          className="w-full rounded-xl border border-dark-100 bg-white px-4 py-2.5 text-sm text-dark-800 placeholder:text-dark-300 resize-none focus:outline-none focus:ring-2 focus:ring-peach-500"
        />
        {errors.note && <p className="text-xs text-danger-500">{errors.note.message}</p>}
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel} className="flex-1">
          Cancel
        </Button>
        <Button type="submit" className="flex-1">
          Review transfer
        </Button>
      </div>
    </form>
  )
}

// ── Transfer row ──────────────────────────────────────────────────────────────

interface TransferRowProps {
  transfer:    Transfer
  fromAccount: Account | undefined
  toAccount:   Account | undefined
  focusId:     string          // account being filtered on ('' = none)
  onDelete:    (id: string) => void
}

function TransferRow({ transfer, fromAccount, toAccount, focusId, onDelete }: TransferRowProps) {
  const isCross = transfer.from_currency !== transfer.to_currency

  // When filtering by one account, show the money as in (+) or out (−) of it
  const isOut = focusId !== '' && transfer.from_account_id === focusId
  const isIn  = focusId !== '' && transfer.to_account_id === focusId

  return (
    <div className="flex items-center gap-3 py-3.5 border-b border-dark-50 last:border-0 group">
      <div className="w-9 h-9 rounded-xl bg-peach-50 flex items-center justify-center shrink-0">
        <ArrowLeftRight className="w-4 h-4 text-peach-500" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-dark-800 truncate">
            {fromAccount?.name ?? 'Unknown'}
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-dark-400 shrink-0" />
          <span className="text-sm font-semibold text-dark-800 truncate">
            {toAccount?.name ?? 'Unknown'}
          </span>
        </div>
        <div className="flex items-center gap-2 mt-0.5 min-w-0">
          <span className="text-xs text-dark-400 shrink-0">
            {formatDate(transfer.date, 'medium')}
          </span>
          {transfer.note && (
            <>
              <span className="text-dark-200">·</span>
              <span className="text-xs text-dark-300 truncate">{transfer.note}</span>
            </>
          )}
        </div>
      </div>

      <div className="text-right shrink-0">
        {isIn ? (
          <p className="text-sm font-bold text-success-600">
            +{formatCurrency(parseFloat(transfer.to_amount), transfer.to_currency)}
          </p>
        ) : (
          <p className={cn('text-sm font-bold', isOut ? 'text-danger-600' : 'text-peach-600')}>
            {isOut ? '−' : ''}
            {formatCurrency(parseFloat(transfer.from_amount), transfer.from_currency)}
          </p>
        )}
        {isCross && !isIn && !isOut && (
          <p className="text-xs text-dark-400">
            → {formatCurrency(parseFloat(transfer.to_amount), transfer.to_currency)}
          </p>
        )}
      </div>

      <button
        onClick={() => onDelete(transfer.id)}
        aria-label="Delete transfer"
        className="sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 p-1.5 rounded-lg text-dark-300 hover:text-danger-500 hover:bg-danger-50 transition-all ml-1 shrink-0"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function TransfersPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const [accounts,   setAccounts]   = useState<Account[]>([])
  const [balances,   setBalances]   = useState<Record<string, number>>({})
  const [balancesOk, setBalancesOk] = useState(true)
  const [transfers,  setTransfers]  = useState<Transfer[]>([])
  const [pageLoading, setPageLoading] = useState(true)
  const [listLoading, setListLoading] = useState(false)
  const [limit,      setLimit]      = useState(PAGE_SIZE)

  const [dateFrom,   setDateFrom]   = useState('')
  const [dateTo,     setDateTo]     = useState('')
  const [accountId,  setAccountId]  = useState('')

  const [modalOpen,  setModalOpen]  = useState(false)
  const [flowKey,    setFlowKey]    = useState(0)
  const [prefill,    setPrefill]    = useState({ from: '', to: '' })
  const [error,      setError]      = useState('')
  const [success,    setSuccess]    = useState('')
  const [deleteId,   setDeleteId]   = useState<string | null>(null)
  const [deleting,   setDeleting]   = useState(false)

  const openFlow = useCallback((from = '', to = '') => {
    setPrefill({ from, to })
    setFlowKey(k => k + 1)     // fresh form every time
    setModalOpen(true)
  }, [])

  // Accounts + balances (once, and after any change)
  const loadAccountsAndBalances = useCallback(async () => {
    if (!user) return
    const { data: accs } = await supabase
      .from('accounts')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
    setAccounts((accs ?? []) as Account[])

    try {
      setBalances(await getAccountBalances())
      setBalancesOk(true)
    } catch {
      setBalancesOk(false)
    }
  }, [user])

  // Transfer history (re-runs when filters change)
  const loadTransfers = useCallback(async () => {
    if (!user) return
    setListLoading(true)

    let q = supabase
      .from('transfers')
      .select('*')
      .eq('user_id', user.id)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
      .range(0, limit - 1)

    if (dateFrom)  q = q.gte('date', dateFrom)
    if (dateTo)    q = q.lte('date', dateTo)
    if (accountId) q = q.or(`from_account_id.eq.${accountId},to_account_id.eq.${accountId}`)

    const { data, error: err } = await q
    if (err) setError(err.message)
    else setTransfers((data ?? []) as Transfer[])
    setListLoading(false)
  }, [user, limit, dateFrom, dateTo, accountId])

  useEffect(() => {
    if (!user) return
    loadAccountsAndBalances().finally(() => setPageLoading(false))
  }, [user, loadAccountsAndBalances])

  useEffect(() => {
    loadTransfers()
  }, [loadTransfers])

  // Deep link from the Accounts page: /transfers?from=<accountId>
  useEffect(() => {
    if (pageLoading) return
    const from = searchParams.get('from')
    const to   = searchParams.get('to')
    if (from || to) {
      openFlow(from ?? '', to ?? '')
      setSearchParams({}, { replace: true })
    }
  }, [pageLoading]) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleDelete() {
    if (!deleteId || !user) return
    setDeleting(true)

    const { error: err } = await supabase
      .from('transfers')
      .delete()
      .eq('id', deleteId)
      .eq('user_id', user.id)

    setDeleting(false)
    setDeleteId(null)

    if (err) {
      setError(err.message)
      return
    }
    setSuccess('Transfer deleted. Account balances have been updated.')
    await Promise.all([loadAccountsAndBalances(), loadTransfers()])
  }

  async function handleTransferSuccess(message: string) {
    setModalOpen(false)
    setSuccess(message)
    setError('')
    // Reload balances and transfer history so both show the new transfer
    await Promise.all([loadAccountsAndBalances(), loadTransfers()])
  }

  function clearFilters() {
    setDateFrom('')
    setDateTo('')
    setAccountId('')
    setLimit(PAGE_SIZE)
  }

  const accountMap = Object.fromEntries(accounts.map(a => [a.id, a]))
  const hasFilters = !!(dateFrom || dateTo || accountId)
  const hasMore    = transfers.length >= limit

  if (pageLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-peach-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-dark-800">Transfers</h2>
          <p className="text-dark-400 text-sm mt-0.5">Move money between your accounts</p>
        </div>
        <Button onClick={() => openFlow()} disabled={!balancesOk}>
          <Plus className="w-4 h-4" /> New transfer
        </Button>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError('')} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess('')} />}
      {!balancesOk && (
        <Alert
          type="warning"
          message="We couldn't load your account balances, so new transfers are paused. Please refresh the page. If this keeps happening, the latest database update may not have been applied yet."
        />
      )}

      {/* Info banner */}
      <div className="bg-peach-50 border border-peach-100 rounded-2xl px-5 py-4">
        <p className="text-sm text-peach-700 font-medium">
          Transfers move money between your own accounts.
          They are not counted as income or expenses.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl shadow-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <SlidersHorizontal className="w-4 h-4 text-dark-400" />
          <span className="text-sm font-semibold text-dark-700">Filter history</span>
          {hasFilters && (
            <button
              onClick={clearFilters}
              className="ml-auto flex items-center gap-1 text-xs font-medium text-peach-600 hover:text-peach-700"
            >
              <X className="w-3 h-3" /> Clear
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-dark-400">Account</label>
            <select
              value={accountId}
              onChange={e => { setAccountId(e.target.value); setLimit(PAGE_SIZE) }}
              className={selectClass}
            >
              <option value="">All accounts</option>
              {accounts.map(a => (
                <option key={a.id} value={a.id}>
                  {a.name}{a.is_archived ? ' (archived)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-dark-400">From date</label>
            <input
              type="date" value={dateFrom} max={dateTo || undefined}
              onChange={e => { setDateFrom(e.target.value); setLimit(PAGE_SIZE) }}
              className={selectClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-dark-400">To date</label>
            <input
              type="date" value={dateTo} min={dateFrom || undefined}
              onChange={e => { setDateTo(e.target.value); setLimit(PAGE_SIZE) }}
              className={selectClass}
            />
          </div>
        </div>
      </div>

      {/* Transfer list */}
      <div className={cn('bg-white rounded-2xl shadow-card transition-opacity', listLoading && 'opacity-60')}>
        {transfers.length > 0 ? (
          <>
            <div className="px-5">
              {transfers.map(t => (
                <TransferRow
                  key={t.id}
                  transfer={t}
                  fromAccount={accountMap[t.from_account_id]}
                  toAccount={accountMap[t.to_account_id]}
                  focusId={accountId}
                  onDelete={id => setDeleteId(id)}
                />
              ))}
            </div>
            {hasMore && (
              <div className="px-5 pb-5 pt-2">
                <Button
                  variant="secondary" fullWidth loading={listLoading}
                  onClick={() => setLimit(l => l + PAGE_SIZE)}
                >
                  Load more
                </Button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-16 px-4">
            <div className="w-16 h-16 rounded-2xl bg-cream-200 flex items-center justify-center mx-auto mb-4">
              <ArrowLeftRight className="w-8 h-8 text-dark-300" />
            </div>
            <h3 className="text-lg font-bold text-dark-700 mb-1">
              {hasFilters ? 'No transfers match these filters' : 'No transfers yet'}
            </h3>
            <p className="text-dark-400 text-sm mb-4">
              {hasFilters
                ? 'Try a different account or date range.'
                : 'Make a transfer to move money between accounts.'}
            </p>
            {hasFilters ? (
              <Button variant="secondary" onClick={clearFilters}>Clear filters</Button>
            ) : (
              <Button onClick={() => openFlow()} disabled={!balancesOk}>
                <Plus className="w-4 h-4" /> New transfer
              </Button>
            )}
          </div>
        )}
      </div>

      {/* New transfer modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New transfer"
        size="lg"
      >
        <TransferFlow
          key={flowKey}
          accounts={accounts}
          balances={balances}
          initialFrom={prefill.from}
          initialTo={prefill.to}
          onSuccess={handleTransferSuccess}
          onCancel={() => setModalOpen(false)}
        />
      </Modal>

      {/* Confirm delete */}
      <ConfirmModal
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete transfer"
        message="This will reverse the transfer: the money goes back to the source account and leaves the destination account. If the destination no longer has enough money, the delete will be blocked."
        confirmLabel="Delete"
        loading={deleting}
      />

    </div>
  )
}
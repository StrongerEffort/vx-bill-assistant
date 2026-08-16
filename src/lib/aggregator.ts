import { applyClassification } from './classifier'
import type {
  BusinessMode,
  CategoryTotal,
  ModeTotal,
  MonthSummary,
  NormalizedTransaction
} from './types'

/** Merge user overrides over inferred fields, re-deriving effective values. */
export function getEffectiveTransaction(transaction: NormalizedTransaction): NormalizedTransaction {
  return applyClassification(transaction)
}

/** Merge incoming transactions into existing ones, de-duplicating by id. */
export function mergeTransactions(
  existing: NormalizedTransaction[],
  incoming: NormalizedTransaction[]
): { transactions: NormalizedTransaction[]; duplicateCount: number } {
  const seen = new Set(existing.map((t) => t.id))
  let duplicateCount = 0
  const added: NormalizedTransaction[] = []
  for (const tx of incoming) {
    if (seen.has(tx.id)) {
      duplicateCount++
    } else {
      seen.add(tx.id)
      added.push(tx)
    }
  }
  return { transactions: [...existing, ...added], duplicateCount }
}

function buildMonth(transactions: NormalizedTransaction[], month: string): MonthSummary {
  const inMonth = transactions.filter((t) => t.month === month)
  let incomeCents = 0
  let expenseCents = 0
  let neutralCents = 0
  let refundCents = 0
  let accountTransferCents = 0
  let transferCents = 0
  let incomeCount = 0
  let expenseCount = 0
  let neutralCount = 0

  const categoryMap = new Map<string, { cents: number; count: number }>()
  const modeMap = new Map<BusinessMode, { cents: number; count: number }>()
  const reviewItems: NormalizedTransaction[] = []

  for (const tx of inMonth) {
    if (tx.analysisKind === 'income') {
      incomeCents += tx.amountCents
      incomeCount++
    } else if (tx.analysisKind === 'expense') {
      expenseCents += tx.amountCents
      expenseCount++
      const cat = categoryMap.get(tx.category) ?? { cents: 0, count: 0 }
      cat.cents += tx.amountCents
      cat.count++
      categoryMap.set(tx.category, cat)
      const mode = modeMap.get(tx.businessMode) ?? { cents: 0, count: 0 }
      mode.cents += tx.amountCents
      mode.count++
      modeMap.set(tx.businessMode, mode)
    } else {
      neutralCents += tx.amountCents
      neutralCount++
    }

    if (tx.category === '退款' && tx.direction === 'income') refundCents += tx.amountCents
    if (tx.category === '中性/账户调拨') accountTransferCents += tx.amountCents
    if (tx.category === '转账代收代付') transferCents += tx.amountCents

    if (tx.needsReview && !tx.isReviewed) reviewItems.push(tx)
  }

  const categoryTotals: CategoryTotal[] = Array.from(categoryMap.entries())
    .map(([category, v]) => ({ category, cents: v.cents, count: v.count }))
    .sort((a, b) => b.cents - a.cents)

  const businessTotals: ModeTotal[] = Array.from(modeMap.entries())
    .map(([mode, v]) => ({ mode, cents: v.cents, count: v.count }))
    .sort((a, b) => b.cents - a.cents)

  reviewItems.sort((a, b) => b.amountCents - a.amountCents)

  return {
    month,
    incomeCents,
    expenseCents,
    netCents: incomeCents - expenseCents,
    neutralCents,
    refundCents,
    accountTransferCents,
    transferCents,
    incomeCount,
    expenseCount,
    neutralCount,
    categoryTotals,
    businessTotals,
    reviewItems,
    incomeDelta: null,
    expenseDelta: null
  }
}

export interface SummaryResult {
  /** Month labels sorted descending (newest first). */
  months: string[]
  summaries: Record<string, MonthSummary>
}

/** Summarize all transactions, filling month-over-month deltas. */
export function summarize(transactions: NormalizedTransaction[]): SummaryResult {
  const effective = transactions.map(getEffectiveTransaction)
  const monthsAsc = Array.from(new Set(effective.map((t) => t.month))).sort()
  const summaries: Record<string, MonthSummary> = {}

  for (let i = 0; i < monthsAsc.length; i++) {
    const month = monthsAsc[i]
    const base = buildMonth(effective, month)
    if (i > 0) {
      const prev = summaries[monthsAsc[i - 1]]
      base.incomeDelta = base.incomeCents - prev.incomeCents
      base.expenseDelta = base.expenseCents - prev.expenseCents
    }
    summaries[month] = base
  }

  return { months: monthsAsc.slice().reverse(), summaries }
}

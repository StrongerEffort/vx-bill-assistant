export type Direction = 'income' | 'expense' | 'neutral' | 'unknown'
export type AnalysisKind = 'income' | 'expense' | 'neutral'
export type BusinessMode = 'business' | 'life' | 'transfer' | 'unknown'
export type Confidence = 'high' | 'medium' | 'low'

export interface NormalizedTransaction {
  /** Stable identity used for de-duplication and overrides. */
  id: string
  sourceFile: string
  sourcePlatform: 'wechat'
  /** Original transaction number from the export (may be empty). */
  transactionId: string
  /** Normalized local time, `YYYY-MM-DD HH:mm:ss`. */
  transactionTime: string
  /** `YYYY-MM`. */
  month: string
  type: string
  counterparty: string
  product: string
  /** Raw direction from the `收/支` column. */
  direction: Direction
  /** Amount in integer cents. */
  amountCents: number
  paymentMethod: string
  status: string
  merchantOrderId: string
  note: string
  /** Effective analytical bucket: real income / real expense / neutral. */
  analysisKind: AnalysisKind
  category: string
  businessMode: BusinessMode
  confidence: Confidence
  /** Human-readable reasons for every non-default decision. */
  reasons: string[]
  needsReview: boolean
  isReviewed: boolean
  /** Only user-edited fields; always wins over inference. */
  overrides?: Partial<Pick<NormalizedTransaction, 'analysisKind' | 'category' | 'businessMode' | 'isReviewed'>>
}

export interface ParseSummary {
  sourceFile: string
  months: string[]
  rawRows: number
  importedRows: number
  duplicateRows: number
  invalidRows: number
  warnings: string[]
  invalidRowsDetail: string[]
}

export interface ParseResult {
  transactions: NormalizedTransaction[]
  summary: ParseSummary
}

export interface CategoryTotal {
  category: string
  cents: number
  count: number
}

export interface ModeTotal {
  mode: BusinessMode
  cents: number
  count: number
}

export interface MonthSummary {
  month: string
  incomeCents: number
  expenseCents: number
  netCents: number
  /** Neutral flow total (refund + account transfer + person transfer). */
  neutralCents: number
  /** Money refunded back to the user (income-side refunds). */
  refundCents: number
  /** Account transfers between the user's own buckets (e.g. 零钱通). */
  accountTransferCents: number
  /** Person-to-person transfers (代收代付 / 垫付 / 借款). */
  transferCents: number
  incomeCount: number
  expenseCount: number
  neutralCount: number
  categoryTotals: CategoryTotal[]
  businessTotals: ModeTotal[]
  /** Transactions flagged for review, most important first. */
  reviewItems: NormalizedTransaction[]
  /** Month-over-month deltas (cents); null when no previous month. */
  incomeDelta: number | null
  expenseDelta: number | null
}

export type FilterState = {
  query: string
  direction: Direction | 'all'
  analysisKind: AnalysisKind | 'all'
  category: string | 'all'
  reviewOnly: boolean
}

export interface Store {
  version: number
  transactions: NormalizedTransaction[]
  lastMonth: string | null
}

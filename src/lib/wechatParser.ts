import * as XLSX from 'xlsx'
import type { Direction, NormalizedTransaction, ParseResult } from './types'

/** Normalize any cell value to a trimmed string. */
function norm(value: unknown): string {
  if (value == null) return ''
  return String(value).trim()
}

/** Treat `/` (WeChat's "empty" marker) as an empty string. */
function clean(value: string): string {
  return value === '/' ? '' : value
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

interface DateParts {
  y: number
  m: number
  d: number
  hh: number
  mi: number
  ss: number
}

/** Convert an Excel date serial to UTC parts without timezone drift. */
function excelSerialToParts(serial: number): DateParts {
  const ms = Math.round((serial - 25569) * 86400000)
  const dt = new Date(ms)
  return {
    y: dt.getUTCFullYear(),
    m: dt.getUTCMonth() + 1,
    d: dt.getUTCDate(),
    hh: dt.getUTCHours(),
    mi: dt.getUTCMinutes(),
    ss: dt.getUTCSeconds()
  }
}

function partsToTime(p: DateParts): { time: string; month: string } {
  const time = `${p.y}-${pad2(p.m)}-${pad2(p.d)} ${pad2(p.hh)}:${pad2(p.mi)}:${pad2(p.ss)}`
  return { time, month: `${p.y}-${pad2(p.m)}` }
}

/** Parse a WeChat transaction time from a serial, Date or string. */
export function parseTransactionTime(raw: unknown): { time: string; month: string } | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 1) {
    return partsToTime(excelSerialToParts(raw))
  }
  if (raw instanceof Date) {
    return {
      time: `${raw.getFullYear()}-${pad2(raw.getMonth() + 1)}-${pad2(raw.getDate())} ${pad2(raw.getHours())}:${pad2(raw.getMinutes())}:${pad2(raw.getSeconds())}`,
      month: `${raw.getFullYear()}-${pad2(raw.getMonth() + 1)}`
    }
  }
  const s = norm(raw)
  const m = s.match(/(\d{4})[-/年.](\d{1,2})[-/月.](\d{1,2})[日号]?(?:[ T]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/)
  if (m) {
    const y = Number(m[1])
    const mo = Number(m[2])
    const d = Number(m[3])
    const hh = m[4] ? Number(m[4]) : 0
    const mi = m[5] ? Number(m[5]) : 0
    const ss = m[6] ? Number(m[6]) : 0
    return { time: `${y}-${pad2(mo)}-${pad2(d)} ${pad2(hh)}:${pad2(mi)}:${pad2(ss)}`, month: `${y}-${pad2(mo)}` }
  }
  return null
}

/** Parse an amount cell (number or string) into integer cents. */
export function parseAmountCents(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.round(raw * 100)
  }
  if (typeof raw === 'string') {
    const s = raw.replace(/[¥￥,，\s元]/g, '').trim()
    if (s === '' || s === '/') return null
    const n = Number.parseFloat(s)
    if (Number.isNaN(n)) return null
    return Math.round(n * 100)
  }
  return null
}

/** Map the `收/支` cell to a direction. */
export function parseDirection(raw: unknown): Direction {
  const s = norm(raw)
  if (s === '收入') return 'income'
  if (s === '支出') return 'expense'
  if (s === '' || s === '/' || s === '中性' || s === '不计收支') return 'neutral'
  return 'unknown'
}

function hashKey(input: string): string {
  let h = 5381
  for (let i = 0; i < input.length; i++) {
    h = ((h << 5) + h + input.charCodeAt(i)) >>> 0
  }
  return 'fallback-' + h.toString(36)
}

interface ColumnMap {
  time: number
  type: number
  counterparty: number
  product: number
  direction: number
  amount: number
  paymentMethod: number
  status: number
  transactionId: number
  merchantOrderId: number
  note: number
}

function buildColumnMap(headerRow: unknown[]): ColumnMap | null {
  const col: Partial<ColumnMap> = {}
  headerRow.forEach((cell, i) => {
    const t = norm(cell)
    if (t === '交易时间') col.time = i
    else if (t === '交易类型') col.type = i
    else if (t === '交易对方') col.counterparty = i
    else if (t === '商品') col.product = i
    else if (t === '收/支') col.direction = i
    else if (t.startsWith('金额')) col.amount = i
    else if (t === '支付方式') col.paymentMethod = i
    else if (t === '当前状态') col.status = i
    else if (t === '交易单号') col.transactionId = i
    else if (t === '商户单号') col.merchantOrderId = i
    else if (t === '备注') col.note = i
  })
  if (col.time == null || col.direction == null || col.amount == null) return null
  return col as ColumnMap
}

/**
 * Locate the WeChat header row (by the `交易时间` column), parse every data row
 * into a normalized transaction, and de-duplicate against existing IDs.
 */
export function parseWechatWorkbook(
  data: ArrayBuffer,
  sourceFile: string,
  existingIds?: Set<string>
): ParseResult {
  const existing = existingIds ?? new Set<string>()
  const warnings: string[] = []
  const invalidRowsDetail: string[] = []

  let wb: XLSX.WorkBook
  try {
    wb = XLSX.read(data, { type: 'array', cellDates: false })
  } catch (err) {
    return {
      transactions: [],
      summary: {
        sourceFile,
        months: [],
        rawRows: 0,
        importedRows: 0,
        duplicateRows: 0,
        invalidRows: 0,
        warnings: [`无法读取文件：${err instanceof Error ? err.message : String(err)}`],
        invalidRowsDetail: []
      }
    }
  }

  const transactions: NormalizedTransaction[] = []
  const months = new Set<string>()
  let headerFound = false
  let rawRows = 0
  let duplicateRows = 0
  let invalidRows = 0

  for (const sheetName of wb.SheetNames) {
    const sheet = wb.Sheets[sheetName]
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: true, defval: '' })
    let headerIdx = -1
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].some((c) => norm(c) === '交易时间')) {
        headerIdx = i
        break
      }
    }
    if (headerIdx < 0) continue

    const col = buildColumnMap(rows[headerIdx])
    if (!col) {
      warnings.push(`工作表「${sheetName}」缺少必需的微信表头（交易时间/收/支/金额）。`)
      continue
    }

    headerFound = true
    for (let i = headerIdx + 1; i < rows.length; i++) {
      const r = rows[i]
      const timeInfo = parseTransactionTime(col.time != null ? r[col.time] : undefined)
      if (!timeInfo) continue // blank / trailing rows

      rawRows++
      const amount = col.amount != null ? parseAmountCents(r[col.amount]) : null
      const direction = col.direction != null ? parseDirection(r[col.direction]) : 'unknown'

      if (amount == null) {
        invalidRows++
        invalidRowsDetail.push(`第 ${i + 1} 行：金额无法解析（原始值「${norm(r[col.amount])}」）`)
        continue
      }

      const transactionId = clean(norm(col.transactionId != null ? r[col.transactionId] : ''))
      if (transactionId && existing.has(transactionId)) {
        duplicateRows++
        continue
      }

      const type = clean(norm(col.type != null ? r[col.type] : ''))
      const counterparty = clean(norm(col.counterparty != null ? r[col.counterparty] : ''))
      const product = clean(norm(col.product != null ? r[col.product] : ''))
      const status = clean(norm(col.status != null ? r[col.status] : ''))
      const paymentMethod = clean(norm(col.paymentMethod != null ? r[col.paymentMethod] : ''))
      const merchantOrderId = clean(norm(col.merchantOrderId != null ? r[col.merchantOrderId] : ''))
      const note = clean(norm(col.note != null ? r[col.note] : ''))

      const fallbackKey = [sourceFile, timeInfo.time, amount, direction, counterparty, product, note].join('|')
      const id = transactionId || hashKey(fallbackKey)

      transactions.push({
        id,
        sourceFile,
        sourcePlatform: 'wechat',
        transactionId,
        transactionTime: timeInfo.time,
        month: timeInfo.month,
        type,
        counterparty,
        product,
        direction,
        amountCents: amount,
        paymentMethod,
        status,
        merchantOrderId,
        note,
        analysisKind: direction === 'income' ? 'income' : direction === 'expense' ? 'expense' : 'neutral',
        category: '其他',
        businessMode: 'unknown',
        confidence: 'low',
        reasons: [],
        needsReview: false,
        isReviewed: false
      })
      months.add(timeInfo.month)
    }
    break // only the first sheet with a WeChat header is used
  }

  if (!headerFound) {
    warnings.push('未找到微信账单表头（请确认文件为微信支付导出的账单明细）。')
  }

  return {
    transactions,
    summary: {
      sourceFile,
      months: Array.from(months).sort(),
      rawRows,
      importedRows: transactions.length,
      duplicateRows,
      invalidRows,
      warnings,
      invalidRowsDetail
    }
  }
}

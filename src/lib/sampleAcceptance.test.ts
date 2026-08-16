// @vitest-environment node
import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import { resolve } from 'node:path'
import { parseWechatWorkbook } from './wechatParser'
import { applyClassification } from './classifier'
import { summarize } from './aggregator'

const filePath = resolve(process.cwd(), 'vx-账单.xlsx')
const hasSample = fs.existsSync(filePath)

describe.skipIf(!hasSample)('sample workbook acceptance', () => {
  const buf = fs.readFileSync(filePath)
  const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
  const parsed = parseWechatWorkbook(arrayBuffer, 'vx-账单.xlsx')
  const classified = parsed.transactions.map(applyClassification)
  const { months, summaries } = summarize(parsed.transactions)

  it('imports all 61 records with no bad rows', () => {
    expect(parsed.summary.rawRows).toBe(61)
    expect(parsed.summary.importedRows).toBe(61)
    expect(parsed.summary.invalidRows).toBe(0)
    expect(parsed.summary.duplicateRows).toBe(0)
    expect(months).toEqual(['2026-05'])
  })

  it('computes the true income / expense / net', () => {
    const s = summaries['2026-05']
    expect(s.incomeCents).toBe(230000)
    expect(s.expenseCents).toBe(111888)
    expect(s.netCents).toBe(118112)
    expect(s.incomeCount).toBe(2)
    expect(s.expenseCount).toBe(48)
    expect(s.neutralCount).toBe(11)
  })

  it('separates neutral flow (refund / account transfer / person transfer)', () => {
    const s = summaries['2026-05']
    expect(s.neutralCents).toBe(229485)
    expect(s.refundCents).toBe(6720)
    expect(s.accountTransferCents).toBe(200000)
    expect(s.transferCents).toBe(16045)
  })

  it('breaks spending down by category', () => {
    const s = summaries['2026-05']
    const byCat = Object.fromEntries(s.categoryTotals.map((c) => [c.category, c.cents]))
    expect(byCat['购物']).toBe(49098)
    expect(byCat['餐饮']).toBe(30740)
    expect(byCat['工作/经营']).toBe(20000)
    expect(byCat['生活服务']).toBe(7250)
    expect(byCat['交通']).toBe(3800)
    expect(byCat['娱乐']).toBe(1000)
  })

  it('surfaces the biggest flagged expenses for review', () => {
    const s = summaries['2026-05']
    expect(s.reviewItems.length).toBeGreaterThan(0)
    expect(s.reviewItems[0].amountCents).toBe(210000)
    const amounts = s.reviewItems.map((t) => t.amountCents)
    expect(amounts).toContain(11200) // 巫山烤全鱼
    expect(amounts).toContain(7995) // 转账给朋友
  })

  it('keeps refunds out of both income and expense', () => {
    const refunds = classified.filter((t) => t.category === '退款')
    expect(refunds).toHaveLength(6)
    expect(refunds.every((t) => t.analysisKind === 'neutral')).toBe(true)
  })
})

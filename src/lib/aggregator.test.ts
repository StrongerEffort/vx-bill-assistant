import { describe, expect, it } from 'vitest'
import { mergeTransactions, summarize } from './aggregator'
import type { Direction, NormalizedTransaction } from './types'

function mk(over: Partial<NormalizedTransaction> = {}): NormalizedTransaction {
  return {
    id: over.id ?? Math.random().toString(36),
    sourceFile: 'test.xlsx',
    sourcePlatform: 'wechat',
    transactionId: over.id ?? '',
    transactionTime: '2026-05-01 12:00:00',
    month: '2026-05',
    type: '',
    counterparty: '',
    product: '',
    direction: 'expense' as Direction,
    amountCents: 100,
    paymentMethod: '',
    status: '',
    merchantOrderId: '',
    note: '',
    analysisKind: 'expense',
    category: '其他',
    businessMode: 'life',
    confidence: 'low',
    reasons: [],
    needsReview: false,
    isReviewed: false,
    ...over
  }
}

describe('mergeTransactions', () => {
  it('deduplicates by id', () => {
    const a = mk({ id: 't1', amountCents: 1000 })
    const b = mk({ id: 't1', amountCents: 1000 })
    const c = mk({ id: 't2', amountCents: 2000 })
    const out = mergeTransactions([a], [b, c])
    expect(out.transactions).toHaveLength(2)
    expect(out.duplicateCount).toBe(1)
  })
})

describe('summarize', () => {
  it('separates income, expense and neutral and computes category totals', () => {
    const txs = [
      mk({ id: 'i1', type: '转账', counterparty: '张岩', product: '转账备注:工资', direction: 'income', amountCents: 100000, month: '2026-05' }),
      mk({ id: 'e1', type: '商户消费', counterparty: '京东', product: '京东-订单', direction: 'expense', amountCents: 5000, month: '2026-05' }),
      mk({ id: 'r1', type: '商户消费-退款', direction: 'income', status: '已全额退款', amountCents: 2000, month: '2026-05' }),
      mk({ id: 'n1', type: '转入零钱通', direction: 'neutral', amountCents: 300000, month: '2026-05' })
    ]
    const { months, summaries } = summarize(txs)
    expect(months).toEqual(['2026-05'])
    const s = summaries['2026-05']
    expect(s.incomeCents).toBe(100000)
    expect(s.expenseCents).toBe(5000)
    expect(s.netCents).toBe(95000)
    expect(s.neutralCents).toBe(302000)
    expect(s.categoryTotals.find((c) => c.category === '购物')?.cents).toBe(5000)
  })
})

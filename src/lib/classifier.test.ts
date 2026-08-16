import { describe, expect, it } from 'vitest'
import { classifyTransaction } from './classifier'
import type { Direction } from './types'

function base(over: Partial<Parameters<typeof classifyTransaction>[0]> = {}) {
  return {
    type: '',
    counterparty: '',
    product: '',
    direction: 'expense' as Direction,
    status: '',
    note: '',
    amountCents: 100,
    ...over
  }
}

describe('classifyTransaction', () => {
  it('classifies refund entries as neutral 退款', () => {
    const out = classifyTransaction(base({ type: '美团平台商户-退款', direction: 'income', status: '已全额退款', amountCents: 4200 }))
    expect(out.analysisKind).toBe('neutral')
    expect(out.category).toBe('退款')
    expect(out.needsReview).toBe(true)
  })

  it('classifies a refunded expense (status 已全额退款) as neutral 退款', () => {
    const out = classifyTransaction(base({ type: '商户消费', counterparty: '美团', direction: 'expense', status: '已全额退款', amountCents: 4200 }))
    expect(out.analysisKind).toBe('neutral')
    expect(out.category).toBe('退款')
  })

  it('classifies account transfers (零钱通) as neutral', () => {
    const out = classifyTransaction(base({ type: '转入零钱通-来自零钱', direction: 'neutral', amountCents: 200000 }))
    expect(out.analysisKind).toBe('neutral')
    expect(out.category).toBe('中性/账户调拨')
    expect(out.needsReview).toBe(false)
  })

  it('recognizes personal transfer income with an income keyword', () => {
    const out = classifyTransaction(base({ type: '转账', counterparty: '张岩', product: '转账备注:陈文5月补助', direction: 'income', amountCents: 210000 }))
    expect(out.analysisKind).toBe('income')
    expect(out.category).toBe('工作/经营')
    expect(out.businessMode).toBe('business')
    expect(out.needsReview).toBe(true)
  })

  it('treats personal transfer income without a keyword as 代收代付', () => {
    const out = classifyTransaction(base({ type: '群收款', counterparty: '樊瑞波', direction: 'income', amountCents: 5600 }))
    expect(out.analysisKind).toBe('neutral')
    expect(out.category).toBe('转账代收代付')
    expect(out.needsReview).toBe(true)
  })

  it('treats personal transfer expense as 代收代付', () => {
    const out = classifyTransaction(base({ type: '转账', counterparty: '樊瑞波', direction: 'expense', amountCents: 7995 }))
    expect(out.analysisKind).toBe('neutral')
    expect(out.category).toBe('转账代收代付')
  })

  it('categorizes merchant expenses by product keyword', () => {
    expect(classifyTransaction(base({ type: '商户消费', counterparty: '京东', product: '京东-订单编号123', amountCents: 3280 })).category).toBe('购物')
    expect(classifyTransaction(base({ type: '商户消费', counterparty: '北京轨道交通', product: '2026-05-28 21:37乘车费用', amountCents: 500 })).category).toBe('交通')
    expect(classifyTransaction(base({ type: '商户消费', counterparty: '中科视拓', product: 'AutoDL服务器租赁', amountCents: 20000 })).category).toBe('工作/经营')
  })

  it('flags large expenses for review', () => {
    const out = classifyTransaction(base({ type: '商户消费', counterparty: '巫山烤全鱼', product: '巫山烤全鱼-美团', amountCents: 11200 }))
    expect(out.analysisKind).toBe('expense')
    expect(out.needsReview).toBe(true)
    expect(out.reasons.join('')).toContain('大额')
  })
})

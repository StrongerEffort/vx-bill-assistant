import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import { parseAmountCents, parseDirection, parseTransactionTime, parseWechatWorkbook } from './wechatParser'

describe('parseTransactionTime', () => {
  it('parses localized date strings', () => {
    expect(parseTransactionTime('2026-05-31 21:02:01')).toEqual({ time: '2026-05-31 21:02:01', month: '2026-05' })
    expect(parseTransactionTime('2026/5/3 8:5')).toEqual({ time: '2026-05-03 08:05:00', month: '2026-05' })
  })

  it('parses Excel date serials', () => {
    // 2026-05-31 21:02:01 corresponds to Excel serial 46174.8764…
    const serial = Date.UTC(2026, 4, 31, 21, 2, 1) / 86400000 + 25569
    const out = parseTransactionTime(serial)
    expect(out?.month).toBe('2026-05')
    expect(out?.time).toBe('2026-05-31 21:02:01')
  })
})

describe('parseAmountCents', () => {
  it('converts numbers and strings to cents', () => {
    expect(parseAmountCents(32.8)).toBe(3280)
    expect(parseAmountCents(2000)).toBe(200000)
    expect(parseAmountCents('20.54')).toBe(2054)
    expect(parseAmountCents('¥1,200.50')).toBe(120050)
  })
})

describe('parseDirection', () => {
  it('maps raw 收/支 values', () => {
    expect(parseDirection('收入')).toBe('income')
    expect(parseDirection('支出')).toBe('expense')
    expect(parseDirection('/')).toBe('neutral')
  })
})

describe('parseWechatWorkbook', () => {
  function buildWorkbook(): ArrayBuffer {
    const ws = XLSX.utils.aoa_to_sheet([
      ['微信支付账单明细'],
      ['共2笔记录'],
      ['交易时间', '交易类型', '交易对方', '商品', '收/支', '金额(元)', '支付方式', '当前状态', '交易单号', '商户单号', '备注'],
      ['2026-05-31 21:02:01', '商户消费', '京东', '京东-订单', '支出', 32.8, '零钱通', '支付成功', 'T1', 'M1', '/'],
      ['2026-05-30 18:11:36', '商户消费', '京东', '京东-订单', '支出', 20.8, '零钱通', '支付成功', 'T2', 'M2', '/'],
      []
    ])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1')
    return XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
  }

  it('locates the header after metadata rows and parses data rows', () => {
    const res = parseWechatWorkbook(buildWorkbook(), 'test.xlsx')
    expect(res.summary.rawRows).toBe(2)
    expect(res.summary.importedRows).toBe(2)
    expect(res.transactions[0].amountCents).toBe(3280)
    expect(res.transactions[0].month).toBe('2026-05')
    expect(res.transactions[0].direction).toBe('expense')
  })

  it('skips duplicate transaction ids on repeated imports', () => {
    const first = parseWechatWorkbook(buildWorkbook(), 'test.xlsx')
    const ids = new Set(first.transactions.map((t) => t.transactionId))
    const second = parseWechatWorkbook(buildWorkbook(), 'test.xlsx', ids)
    expect(second.summary.importedRows).toBe(0)
    expect(second.summary.duplicateRows).toBe(2)
  })
})

const yuan = new Intl.NumberFormat('zh-CN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})

/** Format integer cents as a yuan string with thousands separators. */
export function formatYuan(cents: number): string {
  return `¥${yuan.format(cents / 100)}`
}

export function formatCents(cents: number): string {
  return yuan.format(cents / 100)
}

export function formatSigned(cents: number): string {
  const sign = cents > 0 ? '+' : cents < 0 ? '−' : ''
  return `${sign}¥${yuan.format(Math.abs(cents) / 100)}`
}

import { formatCents } from '../lib/format'
import type { MonthSummary } from '../lib/types'

interface Props {
  months: string[]
  summaries: Record<string, MonthSummary>
}

export default function TrendChart({ months, summaries }: Props) {
  if (months.length === 0) {
    return <p className="muted">暂无数据。</p>
  }
  const max = months.reduce((m, mo) => {
    const s = summaries[mo]
    return Math.max(m, s?.incomeCents ?? 0, s?.expenseCents ?? 0, 1)
  }, 1)

  const rows = months.slice().sort() // ascending for left-to-right time

  return (
    <div className="trend">
      <div className="trend-legend">
        <span className="legend-item">
          <i className="dot income" /> 收入
        </span>
        <span className="legend-item">
          <i className="dot expense" /> 支出
        </span>
      </div>
      <div className="trend-chart">
        {rows.map((m) => {
          const s = summaries[m]
          return (
            <div className="trend-month" key={m}>
              <div className="trend-bars">
                <div
                  className="trend-bar income"
                  style={{ height: `${((s?.incomeCents ?? 0) / max) * 100}%` }}
                  title={`收入 ${formatCents(s?.incomeCents ?? 0)}`}
                />
                <div
                  className="trend-bar expense"
                  style={{ height: `${((s?.expenseCents ?? 0) / max) * 100}%` }}
                  title={`支出 ${formatCents(s?.expenseCents ?? 0)}`}
                />
              </div>
              <div className="trend-month-label">{m}</div>
            </div>
          )
        })}
      </div>
      <div className="trend-values">
        {rows.map((m) => {
          const s = summaries[m]
          return (
            <div className="trend-value-cell" key={m}>
              <span className="income">收 {formatCents(s?.incomeCents ?? 0)}</span>
              <span className="expense">支 {formatCents(s?.expenseCents ?? 0)}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

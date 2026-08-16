import { ArrowDownRight, ArrowUpRight, Minus, Scale, Wallet } from 'lucide-react'
import { formatCents, formatYuan } from '../lib/format'
import type { MonthSummary } from '../lib/types'

interface Props {
  summary: MonthSummary | null
}

function Delta({ cents }: { cents: number | null }) {
  if (cents == null) return null
  if (cents === 0)
    return (
      <span className="delta neutral">
        <Minus size={14} /> 0.00
      </span>
    )
  const up = cents > 0
  return (
    <span className={`delta ${up ? 'up' : 'down'}`}>
      {up ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
      {formatCents(Math.abs(cents))}
    </span>
  )
}

export default function MetricCards({ summary }: Props) {
  if (!summary) return null
  const neutralBreakdown = summary.neutralCents > 0
  return (
    <section className="metrics" aria-label="核心指标">
      <article className="metric-card">
        <p className="metric-label">真实收入</p>
        <p className="metric-value income">{formatYuan(summary.incomeCents)}</p>
        <p className="metric-sub">
          {summary.incomeCount} 笔
          {summary.incomeDelta != null && (
            <>
              {' '}· 较上月 <Delta cents={summary.incomeDelta} />
            </>
          )}
        </p>
      </article>
      <article className="metric-card">
        <p className="metric-label">真实支出</p>
        <p className="metric-value expense">{formatYuan(summary.expenseCents)}</p>
        <p className="metric-sub">
          {summary.expenseCount} 笔
          {summary.expenseDelta != null && (
            <>
              {' '}· 较上月 <Delta cents={summary.expenseDelta} />
            </>
          )}
        </p>
      </article>
      <article className="metric-card">
        <p className="metric-label">
          <Wallet size={14} /> 净结余
        </p>
        <p className={`metric-value ${summary.netCents >= 0 ? 'income' : 'expense'}`}>
          {formatYuan(summary.netCents)}
        </p>
        <p className="metric-sub">真实收入 − 真实支出</p>
      </article>
      <article className="metric-card">
        <p className="metric-label">
          <Scale size={14} /> 剔除的流水
        </p>
        <p className="metric-value neutral">{formatYuan(summary.neutralCents)}</p>
        <p className="metric-sub">
          {neutralBreakdown
            ? `退款 ${formatCents(summary.refundCents)} · 调拨 ${formatCents(summary.accountTransferCents)} · 转账 ${formatCents(summary.transferCents)}`
            : `${summary.neutralCount} 笔非真实收支`}
        </p>
      </article>
    </section>
  )
}

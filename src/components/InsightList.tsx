import { Lightbulb } from 'lucide-react'
import { formatCents, formatYuan } from '../lib/format'
import type { MonthSummary, NormalizedTransaction } from '../lib/types'

interface Props {
  summary: MonthSummary
  transactions: NormalizedTransaction[]
}

export default function InsightList({ summary, transactions }: Props) {
  const insights: string[] = []

  insights.push(
    `本月真实收入 ${formatYuan(summary.incomeCents)}，真实支出 ${formatYuan(summary.expenseCents)}，净结余 ${formatYuan(summary.netCents)}。原始流水中有 ${formatYuan(summary.neutralCents)} 属于退款/调拨/转账，不算真正赚到或花掉。`
  )

  const top = summary.categoryTotals[0]
  const totalExpense = summary.categoryTotals.reduce((s, t) => s + t.cents, 0)
  if (top && totalExpense > 0) {
    insights.push(
      `支出大头是「${top.category}」${formatYuan(top.cents)}（占 ${Math.round((top.cents / totalExpense) * 100)}%），其次是「${summary.categoryTotals[1]?.category ?? '—'}」。`
    )
  }

  const maxExpense = transactions
    .filter((t) => t.analysisKind === 'expense')
    .sort((a, b) => b.amountCents - a.amountCents)[0]
  if (maxExpense) {
    const name = maxExpense.counterparty || maxExpense.product || '未知商户'
    insights.push(`最大单笔支出：「${name}」${formatYuan(maxExpense.amountCents)}（${maxExpense.category}）。`)
  }

  if (summary.refundCents > 0) {
    insights.push(
      `已剔除退款 ${formatYuan(summary.refundCents)}：这些钱已经退回，对应的支出也未计入真实支出。`
    )
  }

  const business = summary.businessTotals.find((b) => b.mode === 'business')
  if (business && business.cents > 0) {
    insights.push(
      `经营/工作相关支出 ${formatYuan(business.cents)}（${business.count} 笔），可留意与收入是否对应。`
    )
  }

  if (summary.reviewItems.length > 0) {
    insights.push(`还有 ${summary.reviewItems.length} 笔流水需要你核查确认（见下方待核查清单）。`)
  }

  return (
    <section className="insights" aria-label="财务洞察">
      <h2 className="section-title">
        <Lightbulb size={16} /> 财务洞察
      </h2>
      <ul>
        {insights.map((text, i) => (
          <li key={i}>{text}</li>
        ))}
      </ul>
    </section>
  )
}

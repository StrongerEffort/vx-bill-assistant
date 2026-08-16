import { formatYuan } from '../lib/format'
import type { CategoryTotal } from '../lib/types'

interface Props {
  totals: CategoryTotal[]
}

export default function CategoryBars({ totals }: Props) {
  const total = totals.reduce((s, t) => s + t.cents, 0)
  const max = totals.length ? totals[0].cents : 1
  if (totals.length === 0) {
    return <p className="muted">本月暂无真实支出分类。</p>
  }
  return (
    <ul className="category-bars">
      {totals.map((t) => (
        <li key={t.category}>
          <div className="category-row">
            <span className="category-name">{t.category}</span>
            <span className="category-amount">{formatYuan(t.cents)}</span>
            <span className="category-count">{t.count}笔</span>
            <span className="category-pct">{total ? Math.round((t.cents / total) * 100) : 0}%</span>
          </div>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${Math.max(3, (t.cents / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

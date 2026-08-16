import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { formatYuan } from '../lib/format'
import type { NormalizedTransaction } from '../lib/types'

interface Props {
  items: NormalizedTransaction[]
  onSelect: (id: string) => void
  onToggleReviewed: (id: string) => void
}

export default function ReviewQueue({ items, onSelect, onToggleReviewed }: Props) {
  if (items.length === 0) {
    return (
      <section className="review" aria-label="待核查">
        <h2 className="section-title">
          <CheckCircle2 size={16} /> 待核查
        </h2>
        <p className="muted">没有需要核查的流水，很干净 👍</p>
      </section>
    )
  }
  return (
    <section className="review" aria-label="待核查">
      <h2 className="section-title">
        <AlertTriangle size={16} /> 待核查（{items.length}）
      </h2>
      <ul className="review-list">
        {items.map((t) => (
          <li key={t.id} className="review-item">
            <button type="button" className="review-main" onClick={() => onSelect(t.id)}>
              <span className={`kind-badge kind-${t.analysisKind}`}>
                {t.analysisKind === 'income' ? '收入' : t.analysisKind === 'expense' ? '支出' : '中性'}
              </span>
              <span className="review-info">
                <span className="review-name">{t.counterparty || t.product || '未知'}</span>
                <span className="review-reason">{t.reasons[0] ?? ''}</span>
              </span>
              <span className={`review-amount ${t.analysisKind}`}>{formatYuan(t.amountCents)}</span>
            </button>
            <button
              type="button"
              className="review-done"
              title="标记已核查"
              onClick={() => onToggleReviewed(t.id)}
            >
              已核查
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

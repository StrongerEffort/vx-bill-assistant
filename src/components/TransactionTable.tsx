import { formatYuan } from '../lib/format'
import type { NormalizedTransaction } from '../lib/types'

interface Props {
  transactions: NormalizedTransaction[]
  onSelect: (id: string) => void
}

function shortTime(time: string): string {
  return time.length >= 16 ? time.slice(5, 16) : time
}

const KIND_LABEL: Record<NormalizedTransaction['analysisKind'], string> = {
  income: '收入',
  expense: '支出',
  neutral: '中性'
}

export default function TransactionTable({ transactions, onSelect }: Props) {
  if (transactions.length === 0) {
    return <p className="muted">没有符合条件的交易。</p>
  }
  return (
    <div className="table-wrap">
      <table className="tx-table">
        <thead>
          <tr>
            <th>时间</th>
            <th>对方</th>
            <th>商品/备注</th>
            <th>类别</th>
            <th className="num">金额</th>
            <th>口径</th>
            <th>核查</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((t) => (
            <tr key={t.id} onClick={() => onSelect(t.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onSelect(t.id)}>
              <td className="nowrap">{shortTime(t.transactionTime)}</td>
              <td className="cell-name">{t.counterparty || t.type || '—'}</td>
              <td className="cell-product" title={t.product || t.note}>
                {t.product || t.note || '—'}
              </td>
              <td>
                <span className="cat-chip">{t.category}</span>
              </td>
              <td className={`num amount-${t.analysisKind}`}>{formatYuan(t.amountCents)}</td>
              <td>
                <span className={`kind-badge kind-${t.analysisKind}`}>{KIND_LABEL[t.analysisKind]}</span>
              </td>
              <td>{t.needsReview && !t.isReviewed ? '⚠ 待核查' : t.isReviewed ? '✓ 已核查' : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

import { RotateCcw, X } from 'lucide-react'
import { formatYuan } from '../lib/format'
import type { AnalysisKind, BusinessMode, NormalizedTransaction } from '../lib/types'

interface Props {
  transaction: NormalizedTransaction
  onChange: (patch: Partial<Pick<NormalizedTransaction, 'analysisKind' | 'category' | 'businessMode' | 'isReviewed'>>) => void
  onReset: () => void
  onClose: () => void
}

const CATEGORIES = [
  '餐饮', '交通', '购物', '居住', '通讯/订阅', '工作/经营', '娱乐', '医疗', '生活服务',
  '其他', '其他收入', '退款', '中性/账户调拨', '转账代收代付'
]

const KIND_LABEL: Record<AnalysisKind, string> = { income: '收入', expense: '支出', neutral: '中性' }
const MODE_LABEL: Record<BusinessMode, string> = { business: '经营', life: '生活', transfer: '转账', unknown: '未知' }
const CONFIDENCE_LABEL = { high: '高', medium: '中', low: '低' } as const

export default function TransactionDrawer({ transaction, onChange, onReset, onClose }: Props) {
  const t = transaction
  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="交易详情">
        <header className="drawer-head">
          <div>
            <h2>{t.counterparty || t.type || '交易详情'}</h2>
            <p className="drawer-sub">
              {t.transactionTime} · {formatYuan(t.amountCents)}
            </p>
          </div>
          <button type="button" className="icon-button" aria-label="关闭" onClick={onClose}>
            <X size={18} />
          </button>
        </header>

        <div className="drawer-body">
          <section>
            <h3>系统判断</h3>
            <dl className="kv">
              <dt>分析口径</dt>
              <dd>
                <select
                  value={t.analysisKind}
                  onChange={(e) => onChange({ analysisKind: e.target.value as AnalysisKind })}
                >
                  <option value="income">收入（计入真实收入）</option>
                  <option value="expense">支出（计入真实支出）</option>
                  <option value="neutral">中性（不计入收支）</option>
                </select>
              </dd>
              <dt>类别</dt>
              <dd>
                <select value={t.category} onChange={(e) => onChange({ category: e.target.value })}>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </dd>
              <dt>业务/生活</dt>
              <dd>
                <select
                  value={t.businessMode}
                  onChange={(e) => onChange({ businessMode: e.target.value as BusinessMode })}
                >
                  {(Object.keys(MODE_LABEL) as BusinessMode[]).map((m) => (
                    <option key={m} value={m}>
                      {MODE_LABEL[m]}
                    </option>
                  ))}
                </select>
              </dd>
              <dt>置信度</dt>
              <dd>{CONFIDENCE_LABEL[t.confidence]}</dd>
            </dl>
          </section>

          <section>
            <h3>命中原因</h3>
            <ul className="reasons">
              {t.reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </section>

          <section>
            <h3>原始字段</h3>
            <dl className="kv raw">
              <dt>交易类型</dt>
              <dd>{t.type || '—'}</dd>
              <dt>交易对方</dt>
              <dd>{t.counterparty || '—'}</dd>
              <dt>商品</dt>
              <dd>{t.product || '—'}</dd>
              <dt>收/支</dt>
              <dd>{t.direction === 'income' ? '收入' : t.direction === 'expense' ? '支出' : t.direction === 'neutral' ? '中性' : '未知'}</dd>
              <dt>支付方式</dt>
              <dd>{t.paymentMethod || '—'}</dd>
              <dt>当前状态</dt>
              <dd>{t.status || '—'}</dd>
              <dt>交易单号</dt>
              <dd className="mono">{t.transactionId || '—'}</dd>
              <dt>商户单号</dt>
              <dd className="mono">{t.merchantOrderId || '—'}</dd>
              <dt>备注</dt>
              <dd>{t.note || '—'}</dd>
            </dl>
          </section>
        </div>

        <footer className="drawer-foot">
          <label className="checkbox">
            <input
              type="checkbox"
              checked={t.isReviewed}
              onChange={(e) => onChange({ isReviewed: e.target.checked })}
            />
            标记为已核查
          </label>
          <button type="button" className="btn-secondary" onClick={onReset}>
            <RotateCcw size={14} /> 重置为自动判断
          </button>
        </footer>
      </aside>
    </div>
  )
}

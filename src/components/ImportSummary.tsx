import { CheckCircle2, X } from 'lucide-react'
import type { ParseResult } from '../lib/types'

interface Props {
  results: ParseResult[]
  onDismiss: () => void
}

export default function ImportSummary({ results, onDismiss }: Props) {
  const totals = results.reduce(
    (acc, r) => {
      acc.rawRows += r.summary.rawRows
      acc.importedRows += r.summary.importedRows
      acc.duplicateRows += r.summary.duplicateRows
      acc.invalidRows += r.summary.invalidRows
      return acc
    },
    { rawRows: 0, importedRows: 0, duplicateRows: 0, invalidRows: 0 }
  )

  const months = Array.from(new Set(results.flatMap((r) => r.summary.months))).sort()
  const warnings = results.flatMap((r) => r.summary.warnings)

  return (
    <section className="import-summary" role="status">
      <div className="import-summary-head">
        <span className="import-summary-icon">
          <CheckCircle2 size={18} />
        </span>
        <div className="import-summary-title">
          <strong>导入完成</strong>
          <span>
            {results.length} 个文件 · 新增 {totals.importedRows} 笔
            {months.length > 0 && ` · 月份 ${months.join('、')}`}
          </span>
        </div>
        <button type="button" className="icon-button" aria-label="关闭" onClick={onDismiss}>
          <X size={18} />
        </button>
      </div>
      <div className="import-summary-stats">
        <span>原始记录 {totals.rawRows}</span>
        <span>新增 {totals.importedRows}</span>
        <span>重复 {totals.duplicateRows}</span>
        <span>无法识别 {totals.invalidRows}</span>
      </div>
      {warnings.length > 0 && (
        <ul className="import-summary-warnings">
          {warnings.map((w, i) => (
            <li key={i}>{w}</li>
          ))}
        </ul>
      )}
    </section>
  )
}

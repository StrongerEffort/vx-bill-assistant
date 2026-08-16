import type { ReactNode } from 'react'
import { ShieldCheck, Upload } from 'lucide-react'
import DataManagementMenu from './DataManagementMenu'

interface Props {
  months: string[]
  selectedMonth: string | null
  onSelectMonth: (month: string) => void
  onImport: () => void
  onClear: () => void
  hasData: boolean
  children: ReactNode
}

export default function AppShell({
  months,
  selectedMonth,
  onSelectMonth,
  onImport,
  onClear,
  hasData,
  children
}: Props) {
  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <p className="eyebrow">BILL ASSISTANT · 本地处理</p>
          <h1>账单管理助手</h1>
        </div>
        <div className="topbar-actions">
          {hasData && months.length > 0 && (
            <label className="month-switch">
              <span className="month-switch-label">月份</span>
              <select
                value={selectedMonth ?? ''}
                onChange={(e) => onSelectMonth(e.target.value)}
                aria-label="选择月份"
              >
                {months.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button type="button" className="btn-secondary import-btn" onClick={onImport}>
            <Upload size={16} /> 导入账单
          </button>
          <DataManagementMenu onClear={onClear} />
          <span className="privacy">
            <ShieldCheck size={16} /> 仅本地处理
          </span>
        </div>
      </header>
      <main className="content">{children}</main>
    </div>
  )
}

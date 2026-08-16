import { Search } from 'lucide-react'
import type { FilterState } from '../lib/types'

interface Props {
  filters: FilterState
  categories: string[]
  onChange: (next: FilterState) => void
}

export default function FilterBar({ filters, categories, onChange }: Props) {
  return (
    <div className="filter-bar">
      <label className="search-box">
        <Search size={15} />
        <input
          type="search"
          placeholder="搜索对方 / 商品 / 备注…"
          value={filters.query}
          onChange={(e) => onChange({ ...filters, query: e.target.value })}
        />
      </label>
      <select
        aria-label="收支方向"
        value={filters.analysisKind}
        onChange={(e) => onChange({ ...filters, analysisKind: e.target.value as FilterState['analysisKind'] })}
      >
        <option value="all">全部口径</option>
        <option value="income">真实收入</option>
        <option value="expense">真实支出</option>
        <option value="neutral">中性/退款/转账</option>
      </select>
      <select
        aria-label="类别"
        value={filters.category}
        onChange={(e) => onChange({ ...filters, category: e.target.value })}
      >
        <option value="all">全部类别</option>
        {categories.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <label className="checkbox">
        <input
          type="checkbox"
          checked={filters.reviewOnly}
          onChange={(e) => onChange({ ...filters, reviewOnly: e.target.checked })}
        />
        仅看待核查
      </label>
    </div>
  )
}

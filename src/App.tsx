import { useMemo, useRef, useState } from 'react'
import AppShell from './components/AppShell'
import ImportDropzone from './components/ImportDropzone'
import ImportSummary from './components/ImportSummary'
import MetricCards from './components/MetricCards'
import TrendChart from './components/TrendChart'
import CategoryBars from './components/CategoryBars'
import InsightList from './components/InsightList'
import ReviewQueue from './components/ReviewQueue'
import FilterBar from './components/FilterBar'
import TransactionTable from './components/TransactionTable'
import TransactionDrawer from './components/TransactionDrawer'
import { parseWechatWorkbook } from './lib/wechatParser'
import { applyClassification } from './lib/classifier'
import { getEffectiveTransaction, mergeTransactions, summarize } from './lib/aggregator'
import { clearStore, loadStore, saveStore } from './lib/storage'
import type { FilterState, NormalizedTransaction, ParseResult, Store } from './lib/types'

const EMPTY_FILTERS: FilterState = {
  query: '',
  direction: 'all',
  analysisKind: 'all',
  category: 'all',
  reviewOnly: false
}

export default function App() {
  const [store, setStore] = useState<Store>(() => loadStore())
  const [selectedMonth, setSelectedMonth] = useState<string | null>(store.lastMonth)
  const [importResults, setImportResults] = useState<ParseResult[] | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const effective = useMemo(() => store.transactions.map(getEffectiveTransaction), [store.transactions])
  const summary = useMemo(() => summarize(store.transactions), [store.transactions])
  const months = summary.months
  const currentMonth = selectedMonth && months.includes(selectedMonth) ? selectedMonth : months[0] ?? null
  const monthSummary = currentMonth ? summary.summaries[currentMonth] : null
  const monthTransactions = useMemo(
    () => effective.filter((t) => t.month === currentMonth),
    [effective, currentMonth]
  )

  const categories = useMemo(
    () => Array.from(new Set(effective.map((t) => t.category))).sort(),
    [effective]
  )

  const filtered = useMemo(() => {
    return monthTransactions.filter((t) => {
      if (filters.query) {
        const q = filters.query.toLowerCase()
        const hay = `${t.counterparty} ${t.product} ${t.note} ${t.type}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      if (filters.analysisKind !== 'all' && t.analysisKind !== filters.analysisKind) return false
      if (filters.category !== 'all' && t.category !== filters.category) return false
      if (filters.reviewOnly && !(t.needsReview && !t.isReviewed)) return false
      return true
    })
  }, [monthTransactions, filters])

  const selectedTransaction = useMemo(
    () => effective.find((t) => t.id === selectedId) ?? null,
    [effective, selectedId]
  )

  async function handleFiles(files: File[]) {
    if (files.length === 0) return
    setBusy(true)
    setImportError(null)
    try {
      const existingIds = new Set(store.transactions.map((t) => t.transactionId).filter(Boolean))
      const results: ParseResult[] = []
      let merged = store.transactions
      for (const file of files) {
        const buf = await file.arrayBuffer()
        const parsed = parseWechatWorkbook(buf, file.name, existingIds)
        const classified = parsed.transactions.map(applyClassification)
        results.push({ ...parsed, transactions: classified })
        classified.forEach((t) => {
          if (t.transactionId) existingIds.add(t.transactionId)
        })
        merged = mergeTransactions(merged, classified).transactions
      }
      const allMonths = Array.from(new Set(merged.map((t) => t.month))).sort()
      const next: Store = {
        version: 1,
        transactions: merged,
        lastMonth: allMonths[allMonths.length - 1] ?? null
      }
      setStore(next)
      saveStore(next)
      setSelectedMonth(next.lastMonth)
      setImportResults(results)
    } catch (err) {
      setImportError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  function onOverride(
    id: string,
    patch: Partial<Pick<NormalizedTransaction, 'analysisKind' | 'category' | 'businessMode' | 'isReviewed'>>
  ) {
    setStore((prev) => {
      const transactions = prev.transactions.map((t) =>
        t.id === id ? { ...t, overrides: { ...(t.overrides ?? {}), ...patch } } : t
      )
      const next = { ...prev, transactions }
      saveStore(next)
      return next
    })
  }

  function onResetOverride(id: string) {
    setStore((prev) => {
      const transactions = prev.transactions.map((t) =>
        t.id === id ? { ...t, overrides: undefined } : t
      )
      const next = { ...prev, transactions }
      saveStore(next)
      return next
    })
  }

  function onToggleReviewed(id: string) {
    const tx = store.transactions.find((t) => t.id === id)
    if (!tx) return
    onOverride(id, { isReviewed: !getEffectiveTransaction(tx).isReviewed })
  }

  function onClear() {
    clearStore()
    setStore({ version: 1, transactions: [], lastMonth: null })
    setSelectedMonth(null)
    setSelectedId(null)
    setFilters(EMPTY_FILTERS)
    setImportResults(null)
    setImportError(null)
  }

  const hasData = store.transactions.length > 0

  return (
    <AppShell
      months={months}
      selectedMonth={currentMonth}
      onSelectMonth={setSelectedMonth}
      onImport={() => inputRef.current?.click()}
      onClear={onClear}
      hasData={hasData}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls"
        multiple
        hidden
        onChange={(e) => {
          const files = e.target.files ? Array.from(e.target.files) : []
          if (files.length) handleFiles(files)
          e.target.value = ''
        }}
      />

      {importError && (
        <section className="error-banner" role="alert">
          导入失败：{importError}
        </section>
      )}

      {!hasData ? (
        <ImportDropzone onFiles={handleFiles} busy={busy} />
      ) : (
        <>
          {importResults && <ImportSummary results={importResults} onDismiss={() => setImportResults(null)} />}

          <MetricCards summary={monthSummary} />

          <div className="grid">
            <section className="panel">
              <h2 className="section-title">收支趋势（按月）</h2>
              <TrendChart months={months} summaries={summary.summaries} />
            </section>
            <section className="panel">
              <h2 className="section-title">支出类别排行</h2>
              <CategoryBars totals={monthSummary?.categoryTotals ?? []} />
            </section>
          </div>

          <InsightList summary={monthSummary!} transactions={monthTransactions} />

          <ReviewQueue
            items={monthSummary?.reviewItems ?? []}
            onSelect={setSelectedId}
            onToggleReviewed={onToggleReviewed}
          />

          <section className="panel">
            <h2 className="section-title">交易明细（{filtered.length}）</h2>
            <FilterBar filters={filters} categories={categories} onChange={setFilters} />
            <TransactionTable transactions={filtered} onSelect={setSelectedId} />
          </section>
        </>
      )}

      {selectedTransaction && (
        <TransactionDrawer
          transaction={selectedTransaction}
          onChange={(patch) => onOverride(selectedTransaction.id, patch)}
          onReset={() => onResetOverride(selectedTransaction.id)}
          onClose={() => setSelectedId(null)}
        />
      )}
    </AppShell>
  )
}

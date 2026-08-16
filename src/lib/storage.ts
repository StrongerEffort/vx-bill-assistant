import type { NormalizedTransaction, Store } from './types'

const STORAGE_KEY = 'bill-assistant:v1'

function emptyStore(): Store {
  return { version: 1, transactions: [], lastMonth: null }
}

/** Load persisted state, rejecting malformed data by returning an empty store. */
export function loadStore(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyStore()
    const parsed = JSON.parse(raw) as Partial<Store>
    if (parsed.version !== 1 || !Array.isArray(parsed.transactions)) return emptyStore()
    return {
      version: 1,
      transactions: parsed.transactions as NormalizedTransaction[],
      lastMonth: typeof parsed.lastMonth === 'string' ? parsed.lastMonth : null
    }
  } catch {
    return emptyStore()
  }
}

export function saveStore(state: Store): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Storage may be unavailable (private mode / quota); the app keeps working in memory.
  }
}

export function clearStore(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}

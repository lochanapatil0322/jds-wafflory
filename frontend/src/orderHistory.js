import { readJSON, writeJSON, removeKey } from './storage'

const KEY = 'orderHistory'
const MAX_ORDERS = 10

const isId = (n) => Number.isInteger(n) && n > 0
const text = (v, max = 100) => (typeof v === 'string' ? v.slice(0, max) : '')

// Stored data is never trusted: every entry is checked and cleaned before use
function clean(entry) {
  if (!entry || typeof entry !== 'object') return null
  if (!isId(entry.id) || !/^[6-9]\d{9}$/.test(String(entry.phone))) return null
  if (!isId(entry.branchId) || !Array.isArray(entry.items)) return null

  const items = entry.items
    .filter((l) => l && isId(l.itemId) && isId(l.variantId) && isId(l.quantity))
    .slice(0, 30)
    .map((l) => ({
      itemId: l.itemId,
      variantId: l.variantId,
      quantity: Math.min(l.quantity, 20),
      name: text(l.name),
      label: text(l.label, 50),
      price: Number.isInteger(l.price) ? l.price : 0,
    }))
  if (items.length === 0) return null

  return {
    id: entry.id,
    phone: String(entry.phone),
    branchId: entry.branchId,
    branchName: text(entry.branchName),
    placedAt: text(entry.placedAt, 40),
    orderType: entry.orderType === 'parcel' ? 'parcel' : 'dine_in',
    total: Number.isInteger(entry.total) ? entry.total : 0,
    items,
  }
}

export function getHistory() {
  const saved = readJSON(KEY, [])
  return Array.isArray(saved) ? saved.map(clean).filter(Boolean) : []
}

export function addToHistory(entry) {
  const cleaned = clean(entry)
  if (!cleaned) return
  const others = getHistory().filter((o) => o.id !== cleaned.id)
  writeJSON(KEY, [cleaned, ...others].slice(0, MAX_ORDERS))
}

export function clearHistory() {
  removeKey(KEY)
}
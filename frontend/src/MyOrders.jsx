import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getMenu } from './api'
import { useCart } from './CartContext'
import { clearHistory, getHistory } from './orderHistory'
import { writeJSON, writeString } from './storage'

function formatWhen(value) {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
}

export default function MyOrders() {
  const navigate = useNavigate()
  const { lines, replaceLines } = useCart()
  const [orders, setOrders] = useState(getHistory)
  const [busyId, setBusyId] = useState(null)
  const [notices, setNotices] = useState({}) // order id -> { kind, message, skipped }

  const setNotice = (id, value) => setNotices((n) => ({ ...n, [id]: value }))

  const track = (order) => {
    writeJSON('lastOrder', { id: order.id, phone: order.phone })
    navigate('/track')
  }

  const orderAgain = async (order) => {
    setBusyId(order.id)
    setNotice(order.id, null)
    try {
      // Fetch the current menu, so prices and sold-out marks are today's
      const menu = await getMenu(order.branchId)
      const found = new Map()
      for (const category of menu.categories) {
        for (const item of category.items) {
          for (const variant of item.variants) found.set(variant.id, { item, variant })
        }
      }

      const newLines = []
      const skipped = []
      for (const line of order.items) {
        const hit = found.get(line.variantId)
        if (hit && hit.item.id === line.itemId && hit.item.is_available) {
          newLines.push({
            variantId: hit.variant.id,
            itemId: hit.item.id,
            name: hit.item.name,
            label: hit.variant.label,
            price: hit.variant.price,
            quantity: line.quantity,
          })
        } else {
          skipped.push(line.name || 'an item')
        }
      }

      if (newLines.length === 0) {
        setNotice(order.id, {
          kind: 'error',
          message: `None of these items are available at ${order.branchName} right now.`,
        })
        return
      }
      if (lines.length > 0 && !window.confirm('Your cart already has items. Replace it with this order?')) {
        return
      }

      replaceLines(newLines)
      writeString('branchId', String(order.branchId))
      const sum = newLines.reduce((s, l) => s + l.price * l.quantity, 0)
      setNotice(order.id, {
        kind: 'ok',
        message: `${newLines.reduce((s, l) => s + l.quantity, 0)} items added to your cart at today's prices (₹${sum}, before any parcel charge).`,
        skipped,
      })
    } catch {
      setNotice(order.id, { kind: 'error', message: 'Could not load the menu. Please check your internet and try again.' })
    } finally {
      setBusyId(null)
    }
  }

  const wipe = () => {
    if (!window.confirm('Delete your list of previous orders from this phone?')) return
    clearHistory()
    setOrders([])
    setNotices({})
  }

  return (
    <div className="relative isolate min-h-screen">
      <div className="fixed inset-0 -z-10">
        <img src="/images/background.jpg" alt="" className="h-full w-full scale-105 object-cover blur-xs" />
        <div className="absolute inset-0 bg-amber-950/45" />
      </div>

      <header className="px-4 pb-4 pt-8 text-center">
        <img
          src="/images/logo.jpg"
          alt="JD's Wafflory logo"
          className="mx-auto h-20 w-20 rounded-full border-4 border-orange-400 object-cover shadow-xl"
        />
        <h1 className="mt-3 text-2xl font-bold text-amber-50">My previous orders</h1>
        <p className="mt-1 text-sm text-amber-100">Saved on this phone only</p>
      </header>

      <main className="mx-auto max-w-2xl px-4 pb-16">
        {orders.length === 0 ? (
          <div className="rounded-2xl bg-white/85 p-8 text-center text-amber-900 shadow-lg backdrop-blur-md">
            <p className="text-lg font-bold">No previous orders on this phone yet</p>
            <p className="mt-1 text-sm">Orders you place from now on will be listed here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((o) => {
              const notice = notices[o.id]
              return (
                <div key={o.id} className="rounded-2xl bg-white/85 p-4 shadow-lg backdrop-blur-md">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xl font-extrabold text-amber-950">#{o.id}</p>
                      <p className="text-sm text-amber-800">
                        {o.branchName} · {formatWhen(o.placedAt)} · {o.orderType === 'parcel' ? 'Parcel' : 'Eat here'}
                      </p>
                    </div>
                    <p className="text-lg font-bold text-amber-950">₹{o.total}</p>
                  </div>

                  <ul className="mt-2 space-y-1 border-t pt-2 text-sm text-amber-950">
                    {o.items.map((l, i) => (
                      <li key={i}>
                        <b>{l.quantity} ×</b> {l.name}
                        {l.label && l.label !== 'Regular' && ` (${l.label})`}
                      </li>
                    ))}
                  </ul>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      disabled={busyId === o.id}
                      onClick={() => orderAgain(o)}
                      className="rounded-xl bg-orange-500 py-2 font-bold text-white hover:bg-orange-600 disabled:opacity-60"
                    >
                      {busyId === o.id ? 'Please wait...' : '🔁 Order again'}
                    </button>
                    <button
                      onClick={() => track(o)}
                      className="rounded-xl bg-amber-100 py-2 font-bold text-amber-900 hover:bg-amber-200"
                    >
                      Track
                    </button>
                  </div>

                  {notice && (
                    <div
                      className={`mt-3 rounded-xl p-3 text-sm font-semibold ${
                        notice.kind === 'ok' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      <p>{notice.message}</p>
                      {notice.skipped?.length > 0 && (
                        <p className="mt-1">Not available right now, so left out: {notice.skipped.join(', ')}.</p>
                      )}
                      {notice.kind === 'ok' && (
                        <Link to="/" className="mt-2 inline-block font-bold underline">
                          Go to the menu to check out →
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        <div className="mt-6 flex flex-col items-center gap-3">
          <Link to="/" className="font-semibold text-orange-300 underline hover:text-orange-200">
            ← Back to the menu
          </Link>
          {orders.length > 0 && (
            <button onClick={wipe} className="text-sm font-semibold text-amber-100 underline hover:text-white">
              Clear my history from this phone
            </button>
          )}
        </div>
      </main>
    </div>
  )
}
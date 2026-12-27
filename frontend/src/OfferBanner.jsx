import { useEffect, useState } from 'react'
import { getActiveOffers } from './api'

function untilText(value) {
  const d = new Date(`${value}T00:00:00`)
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export default function OfferBanner() {
  const [offers, setOffers] = useState([])
  const [hidden, setHidden] = useState([])
  const [big, setBig] = useState(null)

  useEffect(() => {
    let ignore = false
    getActiveOffers()
      .then((data) => {
        if (!ignore) setOffers(data)
      })
      .catch(() => {})
    return () => {
      ignore = true
    }
  }, [])

  const shown = offers.filter((o) => !hidden.includes(o.id))
  if (shown.length === 0) return null

  return (
    <div className="mt-4 space-y-2">
      {shown.map((o) => (
        <div
          key={o.id}
          className="relative rounded-2xl bg-gradient-to-r from-orange-500 to-amber-400 p-3 pt-10 shadow-lg"
        >
          {o.image_url && (
            <button type="button" onClick={() => setBig(o)} className="mb-2 block w-full rounded-xl bg-white">
              <img src={o.image_url} alt={o.title} className="mx-auto max-h-72 max-w-full rounded-xl object-contain" />
            </button>
          )}
          <div className="min-w-0 break-words">
            <p className="text-lg font-extrabold text-white">🎉 {o.title}</p>
            <p className="mt-1 text-sm font-semibold text-amber-950">{o.message}</p>
            <p className="mt-1 text-xs font-semibold text-white/90">
              Valid until {untilText(o.end_date)} · Mention it at the cart
            </p>
          </div>
          <button
            onClick={() => setHidden((h) => [...h, o.id])}
            aria-label="Close this offer"
            className="absolute right-2 top-2 rounded-full px-2 text-xl leading-none text-white hover:bg-white/20"
          >
            ×
          </button>
        </div>
      ))}
      {big && (
        <button type="button" onClick={() => setBig(null)} aria-label="Close banner"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3">
          <img src={big.image_url} alt={big.title} className="max-h-full max-w-full object-contain" />
        </button>
      )}
    </div>
  )
}
import { useEffect, useState } from 'react'
import { getActiveOffers } from './api'

function untilText(value) {
  const d = new Date(`${value}T00:00:00`)
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export default function OfferBanner() {
  const [offers, setOffers] = useState([])
  const [hidden, setHidden] = useState([])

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
          className="relative flex items-center gap-3 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-400 p-3 pr-10 shadow-lg"
        >
          {o.image_url && (
            <img src={o.image_url} alt={o.title} className="h-24 w-24 shrink-0 rounded-xl bg-white object-cover sm:h-28 sm:w-28" />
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
    </div>
  )
}
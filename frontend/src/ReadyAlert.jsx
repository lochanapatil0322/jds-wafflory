import { useEffect, useState } from 'react'
import { trackOrder } from './api'
import { useAuth } from './AuthContext'
import { readJSON, writeJSON } from './storage'

let audio
// Browsers allow sound only after the customer has tapped the page once
const unlock = () => {
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return
  audio = audio || new Ctx()
  audio.resume()
}
window.addEventListener('pointerdown', unlock)

const ring = () => {
  navigator.vibrate?.([300, 150, 300])
  if (!audio) return
  ;[0, 0.35, 0.7].forEach((delay) => {
    const tone = audio.createOscillator()
    tone.frequency.value = 880
    tone.connect(audio.destination)
    tone.start(audio.currentTime + delay)
    tone.stop(audio.currentTime + delay + 0.2)
  })
}

export default function ReadyAlert() {
  const { auth } = useAuth()
  const [ready, setReady] = useState(null)

  useEffect(() => {
    if (auth) return // owner and staff do not need this
    const check = async () => {
      const last = readJSON('lastOrder', null)
      if (!last?.id || readJSON('readySeen', null) === last.id) return
      try {
        const order = await trackOrder(last.id, last.phone)
        if (order.status !== 'ready' || readJSON('readySeen', null) === last.id) return
        writeJSON('readySeen', last.id)
        setReady(last.id)
        ring()
      } catch (err) {
        // Order not found: stop asking. No internet: try again next time
        if (err.response?.status === 404) writeJSON('readySeen', last.id)
      }
    }
    check()
    const timer = setInterval(check, 15000)
    return () => clearInterval(timer)
  }, [auth])

  if (!ready) return null
  return (
    <div role="alert" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-xs rounded-3xl bg-amber-50 p-6 text-center">
        <p className="text-5xl">🧇</p>
        <h2 className="mt-2 text-xl font-extrabold text-amber-950">Your order is ready!</h2>
        <p className="mt-1 text-sm text-amber-900">Please collect it from the cart.</p>
        <button onClick={() => setReady(null)} className="mt-4 rounded-full bg-orange-500 px-8 py-2 font-bold text-white">
          OK
        </button>
      </div>
    </div>
  )
}
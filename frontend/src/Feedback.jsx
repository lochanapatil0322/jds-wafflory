import { useEffect, useState } from 'react'
import api from './api'

const box = 'w-full rounded-xl border-2 border-amber-200 bg-white px-3 py-2 text-amber-950'
const btn = 'rounded-full bg-orange-500 px-4 py-2 text-sm font-bold text-white'

// item = null means a review of the shop; kind "complaint" is private
export function FeedbackModal({ kind, item, onClose }) {
  const [f, setF] = useState({ name: '', phone: '', message: '', stars: 0 })
  const [list, setList] = useState([])
  const [note, setNote] = useState('')
  const review = kind === 'review'
  const load = () =>
    review &&
    api.get('/feedback/reviews', { params: { item_id: item?.id } })
      .then((r) => setList(r.data)).catch(() => {})
  useEffect(() => { load() }, [])
  const send = async (e) => {
    e.preventDefault()
    try {
      await api.post('/feedback', {
        ...f, kind, item_id: item?.id, stars: f.stars || null, phone: f.phone || null,
      })
      setNote('Thank you! We got your message.')
      setF({ name: '', phone: '', message: '', stars: 0 })
      load()
    } catch (err) {
      const d = err.response?.data?.detail
      setNote(typeof d === 'string' ? d : d?.[0]?.msg || 'Could not send. Please try again.')
    }
  }
  const input = (key, placeholder) => (
    <input className={box} placeholder={placeholder} value={f[key]} required
      onChange={(e) => setF({ ...f, [key]: e.target.value })} />
  )
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <form onSubmit={send} className="max-h-[90vh] w-full max-w-sm space-y-3 overflow-y-auto rounded-3xl bg-amber-50 p-5">
        <div className="flex justify-between">
          <h2 className="font-bold text-amber-950">{review ? `Review ${item?.name || 'us'}` : 'Complaint box'}</h2>
          <button type="button" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {review && (
          <div className="text-3xl text-orange-500">
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} aria-label={`${n} stars`} onClick={() => setF({ ...f, stars: n })}>
                {n <= f.stars ? '★' : '☆'}
              </button>
            ))}
          </div>
        )}
        {input('name', 'Your name')}
        {!review && input('phone', '10-digit phone number')}
        <textarea className={box} maxLength={500} value={f.message}
          placeholder={review ? 'Your comment (optional)' : 'What went wrong?'}
          onChange={(e) => setF({ ...f, message: e.target.value })} />
        <button className={btn}>Send</button>
        {note && <p className="text-sm font-semibold">{note}</p>}
        {list.map((r) => (
          <p key={r.id} className="rounded-xl bg-white p-2 text-sm">
            <b>{r.name}</b> {'★'.repeat(r.stars)}<br />{r.message}
          </p>
        ))}
      </form>
    </div>
  )
}

// All reviews the owner has not hidden, shown to every visitor
export function ReviewWall({ refresh }) {
  const [list, setList] = useState([])
  useEffect(() => {
    api.get('/feedback/reviews', { params: { every: true } })
      .then((r) => setList(r.data)).catch(() => {})
  }, [refresh])
  if (!list.length) return null
  return (
    <section className="mt-4 rounded-2xl bg-white/90 p-4">
      <h2 className="font-bold text-amber-950">Customer reviews</h2>
      <div className="max-h-80 space-y-2 overflow-y-auto">
        {list.map((r) => (
          <p key={r.id} className="border-b border-amber-100 py-2 text-sm text-amber-950">
            <b>{r.name}</b> <span className="text-orange-500">{'★'.repeat(r.stars)}</span>
            {r.item && <span> · {r.item}</span>}<br />{r.message}
          </p>
        ))}
      </div>
    </section>
  )
}

export function Inbox({ role }) {
  const [rows, setRows] = useState([])
  const load = () => api.get('/admin/feedback').then((r) => setRows(r.data)).catch(() => {})
  useEffect(() => {
    load()
    const t = setInterval(load, 30000)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="space-y-2">
      {rows.length === 0 && <p>No feedback yet.</p>}
      {rows.map((r) => (
        <div key={r.id} className={`rounded-2xl bg-white p-3 shadow-sm ${r.done ? 'opacity-50' : ''}`}>
          <p className="font-bold">
            {r.kind === 'complaint' ? '⚠️ Complaint' : '★'.repeat(r.stars)} · {r.name} {r.phone}
          </p>
          <p>{r.message}</p>
          {(r.kind === 'complaint' || role === 'owner') && (
            <button className={btn} onClick={() => api.patch(`/admin/feedback/${r.id}`).then(load)}>
              {r.kind === 'complaint' ? (r.done ? 'Reopen' : 'Mark solved') : r.done ? 'Show' : 'Hide'}
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
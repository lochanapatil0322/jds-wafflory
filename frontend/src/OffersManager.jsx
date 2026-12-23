import { useCallback, useEffect, useState } from 'react'
import { createOffer, getAdminOffers, updateOffer, uploadBanner } from './api'

const IDEAS = ['Diwali special', 'New Year treat', 'Christmas special', 'Holi special', 'Opening week', 'Weekend special']

// Today's date in Indian time, written like 2026-12-06
const todayIST = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })

function addDays(value, days) {
  const d = new Date(`${value}T00:00:00`)
  d.setDate(d.getDate() + days)
  return d.toLocaleDateString('en-CA')
}

function pretty(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function statusOf(offer, today) {
  if (!offer.is_active) return { label: 'Turned off', style: 'bg-gray-200 text-gray-700' }
  if (offer.end_date < today) return { label: 'Ended', style: 'bg-gray-200 text-gray-700' }
  if (offer.start_date > today) return { label: 'Scheduled', style: 'bg-blue-100 text-blue-800' }
  return { label: 'Live now', style: 'bg-green-100 text-green-800' }
}

function errorMessage(err) {
  const detail = err.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) return 'Please check the details you entered.'
  return 'That did not work. Please try again.'
}

const emptyForm = () => ({ id: null, title: '', message: '', start: todayIST(), end: addDays(todayIST(), 6) })

export default function OffersManager() {
  const [offers, setOffers] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState(null) // null = form closed
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(async () => {
    try {
      setOffers(await getAdminOffers())
      setError('')
      setLoaded(true)
    } catch (err) {
      if (err.response?.status !== 401) setError('Could not load the offers. Please try again.')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const today = todayIST()

  const submit = async (e) => {
    e.preventDefault()
    setFormError('')
    const title = form.title.trim()
    const message = form.message.trim()
    if (title.length < 2) return setFormError('Please write a title.')
    if (message.length < 2) return setFormError('Please write the offer message.')
    if (!form.start || !form.end) return setFormError('Please choose the start and end dates.')
    if (form.end < form.start) return setFormError('The end date cannot be before the start date.')

    setSaving(true)
    try {
      const body = { title, message, start_date: form.start, end_date: form.end }
      if (form.id) await updateOffer(form.id, body)
      else await createOffer(body)
      setForm(null)
      await load()
    } catch (err) {
      if (err.response?.status !== 401) setFormError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const toggle = async (offer) => {
    setBusyId(offer.id)
    try {
      await updateOffer(offer.id, { is_active: !offer.is_active })
      await load()
    } catch (err) {
      if (err.response?.status !== 401) setError(errorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  const inputStyle =
    'w-full rounded-xl border-2 border-amber-200 bg-white px-3 py-2 text-amber-950 outline-none focus:border-orange-500'

  return (
    <div>
      <p className="rounded-xl bg-amber-100 p-3 text-sm text-amber-900">
        An offer appears as a banner on the menu page between its start and end dates. <b>It only shows a message. The
        prices in the system do not change</b>, so the staff must give the offer at the cart. Write offers that are easy
        to give by hand, such as a free item, and not a percentage off the total.
      </p>

      {!form && (
        <button
          onClick={() => {
            setFormError('')
            setForm(emptyForm())
          }}
          className="mt-3 rounded-xl bg-orange-500 px-4 py-2 font-bold text-white hover:bg-orange-600"
        >
          + New offer
        </button>
      )}

      {form && (
        <form onSubmit={submit} className="mt-3 space-y-3 rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-lg font-bold text-amber-950">{form.id ? 'Edit offer' : 'New offer'}</p>

          <div>
            <label className="text-sm font-semibold text-amber-950">Title</label>
            <input
              value={form.title}
              maxLength={60}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="For example: Diwali special"
              className={`mt-1 ${inputStyle}`}
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {IDEAS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => setForm({ ...form, title: idea })}
                  className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-200"
                >
                  {idea}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-semibold text-amber-950">Message</label>
            <textarea
              value={form.message}
              maxLength={200}
              rows={3}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="For example: Get a free Waffle Pop with any Sharing bowl"
              className={`mt-1 ${inputStyle}`}
            />
            <p className="text-xs text-amber-800">{form.message.length}/200</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-semibold text-amber-950">Starts on</label>
              <input
                type="date"
                value={form.start}
                onChange={(e) => setForm({ ...form, start: e.target.value })}
                className={`mt-1 ${inputStyle}`}
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-amber-950">Ends on</label>
              <input
                type="date"
                value={form.end}
                min={form.start}
                onChange={(e) => setForm({ ...form, end: e.target.value })}
                className={`mt-1 ${inputStyle}`}
              />
            </div>
          </div>

          {formError && (
            <p className="rounded-xl bg-red-100 p-3 text-sm font-semibold text-red-800">{formError}</p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setForm(null)}
              className="rounded-xl bg-amber-100 py-3 font-bold text-amber-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-orange-500 py-3 font-bold text-white hover:bg-orange-600 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save offer'}
            </button>
          </div>
        </form>
      )}

      {error && (
        <p className="mt-3 rounded-xl bg-red-100 p-3 text-center font-semibold text-red-800">{error}</p>
      )}
      {!loaded && !error && <p className="mt-6 text-center text-amber-900">Loading offers...</p>}
      {loaded && offers.length === 0 && (
        <div className="mt-4 rounded-2xl bg-white p-8 text-center text-amber-900 shadow-sm">
          <p className="text-lg font-bold">No offers yet</p>
          <p className="mt-1 text-sm">Tap New offer to create one for an occasion.</p>
        </div>
      )}

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {offers.map((o) => {
          const status = statusOf(o, today)
          return (
            <div key={o.id} className="rounded-2xl bg-white p-4 shadow-sm">
              {o.image_url && <img src={o.image_url} alt="" className="mb-2 w-full rounded-xl" />}
              <label className="mb-2 block text-sm font-semibold text-orange-700">
                {o.image_url ? 'Change banner' : 'Upload banner'}
                <input type="file" accept="image/*" className="block"
                  onChange={(e) => e.target.files[0] &&
                    uploadBanner(o.id, e.target.files[0]).then(load)
                      .catch(() => setError('Could not upload the banner.'))} />
              </label>
              <div className="flex items-start justify-between gap-2">
                <p className="font-bold text-amber-950">{o.title}</p>
                <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${status.style}`}>
                  {status.label}
                </span>
              </div>
              <p className="mt-1 text-sm text-amber-900">{o.message}</p>
              <p className="mt-1 text-xs font-semibold text-amber-800">
                {pretty(o.start_date)} to {pretty(o.end_date)}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    setFormError('')
                    setForm({ id: o.id, title: o.title, message: o.message, start: o.start_date, end: o.end_date })
                  }}
                  className="rounded-xl bg-amber-100 py-2 text-sm font-bold text-amber-900 hover:bg-amber-200"
                >
                  Edit
                </button>
                <button
                  disabled={busyId === o.id}
                  onClick={() => toggle(o)}
                  className="rounded-xl bg-orange-100 py-2 text-sm font-bold text-orange-800 hover:bg-orange-200 disabled:opacity-60"
                >
                  {o.is_active ? 'Turn off' : 'Turn on'}
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
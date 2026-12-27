import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getBranches, getMenu } from './api'
import { useCart } from './CartContext'
import CartPanel from './CartPanel'
import FindUs, { ContactLinks } from './FindUs'
import { useFavorites } from './useFavorites'
import { readString, writeString } from './storage'
import OfferBanner from './OfferBanner'
import api from './api'
import { FeedbackModal, ReviewWall } from './Feedback'

// One big photo per category. To change a photo, save a new file with the same
// name in frontend/public/images/
const CATEGORY_IMAGES = {
  'Waffle Pop': '/images/pop.jpg',
  'Waffle Chocolate Sandwich': '/images/sandwich.jpg',
  'Chocolate Cake Bowl': '/images/bowl.jpg',
  'Strawberry Chocolate Glass': '/images/glass.jpg',
}

const FAVORITES_TAB = 'favorites'

function App({ onStaffLogin }) {
  const [feedback, setFeedback] = useState(null)
  const [ratings, setRatings] = useState({})
  const [reviews, setReviews] = useState([])
  useEffect(() => {
    if (!feedback) api.get('/feedback/ratings').then((r) => setRatings(r.data)).catch(() => {})
    if (!feedback) api.get('/feedback/reviews', { params: { every: true } })
      .then((r) => setReviews(r.data)).catch(() => {})
  }, [feedback])
  const { addLine, lines, itemCount, subtotal, clearCart } = useCart()
  const { ids: favoriteIds, isFavorite, toggle } = useFavorites()
  const [branches, setBranches] = useState([])
  const [branchId, setBranchId] = useState(null)
  const [menu, setMenu] = useState(null)
  const [activeCategory, setActiveCategory] = useState(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    getBranches()
      .then((data) => {
        setBranches(data)
        if (data.length > 0) {
          const saved = Number(readString('branchId'))
          setBranchId(data.some((b) => b.id === saved) ? saved : data[0].id)
        }
      })
      .catch(() => setError('Could not load the branches. Is the backend running?'))
  }, [])

  useEffect(() => {
    if (branchId === null) return
    let ignore = false

    getMenu(branchId)
      .then((data) => {
        if (ignore) return
        setMenu(data)
        setActiveCategory(data.categories[0]?.id ?? null)
        setError('')
      })
      .catch(() => {
        if (!ignore) setError('Could not load the menu.')
      })

    return () => {
      ignore = true
    }
  }, [branchId])

  const selectBranch = (id) => {
    if (id === branchId) return
    if (itemCount > 0 && !window.confirm('Changing the branch will empty your cart. Continue?')) {
      return
    }
    clearCart()
    setBranchId(id)
    writeString('branchId', String(id))
  }

  // Favourites are shown as one extra "category" made of the saved items
  const allItems = menu ? menu.categories.flatMap((c) => c.items) : []
  const favoriteItems = allItems.filter((i) => favoriteIds.includes(i.id))

  const category =
    activeCategory === FAVORITES_TAB
      ? { id: FAVORITES_TAB, name: 'Your favorites', items: favoriteItems }
      : menu?.categories.find((c) => c.id === activeCategory)
  const currentBranch = branches.find((b) => b.id === branchId)
  const openFavorites = () => {
    setActiveCategory(FAVORITES_TAB)
    // wait a moment for the list to appear, then scroll to it
    setTimeout(
      () =>
        document
          .getElementById('favorites-card')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      80,
    )
  }
  const closeFavorites = () => setActiveCategory(menu?.categories[0]?.id ?? null)
  return (
    <div className="relative isolate min-h-screen">
      {/* Photo background, fixed so it stays while you scroll */}
      <div className="fixed inset-0 -z-10">
        <img
          src="/images/background.jpg"
          alt=""
          className="h-full w-full scale-105 object-cover blur-xs"
        />
        <div className="absolute inset-0 bg-amber-950/45" />
      </div>

      {/* Contact links in the top right corner */}
      <div className="flex justify-end px-4 pt-3">
        <ContactLinks />
      </div>

      {/* Header */}
      <header className="px-4 pb-4 pt-2 text-center">
        <img
          src="/images/logo.jpg"
          alt="JD's Wafflory logo"
          className="mx-auto h-24 w-24 rounded-full border-4 border-orange-400 object-cover shadow-xl"
        />
        <h1 className="mt-3 text-3xl font-bold text-amber-50">JD's Wafflory</h1>
        <p className="mt-1 text-sm font-semibold tracking-widest text-orange-300">
          CRISP • WARM • PERFECT
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Link
            to="/track"
            className="rounded-full bg-white/20 px-4 py-1.5 text-sm font-semibold text-amber-50 backdrop-blur-md hover:bg-white/30"
          >
            Track my order
          </Link>
          <button
            onClick={openFavorites}
            className="rounded-full bg-white/20 px-4 py-1.5 text-sm font-semibold text-amber-50 backdrop-blur-md hover:bg-white/30"
          >
            ❤️ Favorites{favoriteItems.length > 0 && ` (${favoriteItems.length})`}
          </button>
          <Link
            to="/my-orders"
            className="rounded-full bg-white/20 px-4 py-1.5 text-sm font-semibold text-amber-50 backdrop-blur-md hover:bg-white/30"
          >
            🧾 My orders
          </Link>
          <button onClick={() => setFeedback({ kind: 'review' })} className="rounded-full bg-white/20 px-4 py-1.5 text-sm font-semibold text-amber-50 backdrop-blur-md hover:bg-white/30">
            ⭐ Reviews
          </button>
          <button onClick={() => setFeedback({ kind: 'complaint' })} className="rounded-full bg-white/20 px-4 py-1.5 text-sm font-semibold text-amber-50 backdrop-blur-md hover:bg-white/30">
            📮 Complaint box
          </button>
          <button onClick={onStaffLogin} className="rounded-full bg-white/20 px-4 py-1.5 text-sm font-semibold text-amber-50 backdrop-blur-md hover:bg-white/30">
            🔑 Owner / staff login
          </button>
        </div>
      </header>

      <main className={`mx-auto max-w-5xl px-4 ${itemCount > 0 ? 'pb-28' : 'pb-16'}`}>
        {error && (
          <p className="mt-4 rounded-xl bg-red-100/90 p-3 text-center text-red-800">{error}</p>
        )}

        <FindUs branches={branches} />
        <OfferBanner />
        <ReviewWall refresh={feedback} />

        {/* Branch picker */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          {branches.map((b) => (
            <button
              key={b.id}
              onClick={() => selectBranch(b.id)}
              className={`rounded-2xl border-2 p-3 text-left backdrop-blur-md transition ${
                b.id === branchId
                  ? 'border-orange-400 bg-white/85 shadow-lg'
                  : 'border-white/20 bg-white/20 hover:bg-white/30'
              }`}
            >
              <p className={`font-bold ${b.id === branchId ? 'text-amber-900' : 'text-amber-50'}`}>
                {b.name}
              </p>
              <p
                className={`text-sm font-semibold ${
                  b.is_open
                    ? b.id === branchId ? 'text-green-700' : 'text-green-300'
                    : b.id === branchId ? 'text-red-700' : 'text-red-300'
                }`}
              >
                {b.is_open ? 'Open now' : 'Closed'}
              </p>
            </button>
          ))}
        </div>

        {menu && !menu.is_open && (
          <p className="mt-4 rounded-2xl bg-amber-200/90 p-3 text-center font-semibold text-amber-900 backdrop-blur-md">
            This branch is closed right now. We are open from 6 PM to 12 AM. You can look at the
            menu, but ordering opens at 6 PM.
          </p>
        )}

        {/* Category tabs, with the favourites tab at the end */}
        {menu && (
          <div className="mt-5 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {menu.categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setActiveCategory(c.id)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold backdrop-blur-md transition ${
                  c.id === activeCategory
                    ? 'bg-orange-500 text-white shadow-lg'
                    : 'bg-white/25 text-amber-50 hover:bg-white/35'
                }`}
              >
                {c.name}
              </button>
            ))}

          </div>
        )}

        {/* One big photo for the whole category, in the middle */}
        {category && CATEGORY_IMAGES[category.name] && (
          <div className="mx-auto mt-4 max-w-md rounded-3xl bg-white/80 p-4 shadow-2xl backdrop-blur-md">
            <div className="flex h-56 items-center justify-center overflow-hidden rounded-2xl bg-amber-100 sm:h-64">
              <img
                src={CATEGORY_IMAGES[category.name]}
                alt={category.name}
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <h2 className="mt-3 text-center text-xl font-bold text-amber-950">{category.name}</h2>
          </div>
        )}

        {category?.id === FAVORITES_TAB && (
          <div
            id="favorites-card"
            className="mx-auto mt-4 max-w-md scroll-mt-4 rounded-3xl bg-white/80 p-4 text-center shadow-2xl backdrop-blur-md"
          >
            <h2 className="text-xl font-bold text-amber-950">❤️ Your favorites</h2>
            <p className="mt-1 text-sm text-amber-900">
              {favoriteItems.length === 0
                ? 'No favorites yet. Tap the heart on any item to save it here.'
                : 'Saved on this phone. Tap the heart again to remove an item.'}
            </p>
            <button
              onClick={closeFavorites}
              className="mt-3 rounded-full bg-orange-500 px-4 py-1.5 text-sm font-bold text-white hover:bg-orange-600"
            >
              ← Back to the menu
            </button>
          </div>
        )}

        {menu?.is_open && (
          <p className="mt-3 text-sm text-amber-100">Tap a price to add it to your cart.</p>
        )}

        {/* Items */}
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {category?.items.map((item) => {
            const canOrder = menu.is_open && item.is_available
            const favorite = isFavorite(item.id)
            return (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-2xl bg-white/85 p-3 shadow-lg backdrop-blur-md"
              >
                {/* Only items that have their own photo show a small picture */}
                {item.image_url && (
                  <img
                    src={item.image_url}
                    alt={item.name}
                    loading="lazy"
                    className={`h-16 w-16 shrink-0 rounded-xl object-cover ${
                      item.is_available ? '' : 'grayscale'
                    }`}
                  />
                )}
                <div className="flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      className={`font-bold leading-tight text-amber-950 ${
                        item.is_available ? '' : 'opacity-60'
                      }`}
                    >
                      {item.name}
                    </h3>
                    <div className="flex shrink-0 items-center gap-2">
                      {!item.is_available && (
                        <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">
                          Sold out
                        </span>
                      )}
                      <button
                        onClick={() => toggle(item.id)}
                        aria-pressed={favorite}
                        aria-label={favorite ? `Remove ${item.name} from favorites` : `Add ${item.name} to favorites`}
                        title={favorite ? 'Remove from favorites' : 'Add to favorites'}
                        className="rounded-full p-1 text-xl leading-none transition hover:scale-110"
                      >
                        {favorite ? '❤️' : '🤍'}
                      </button>
                    </div>
                  </div>
                  <button
                    onClick={() => setFeedback({ kind: 'review', item })}
                    className="text-sm font-semibold text-orange-700"
                  >
                    {ratings[item.id] ? `★ ${ratings[item.id][0]} (${ratings[item.id][1]})` : '☆ Rate this'}
                  </button>
                  {reviews.filter((r) => r.item_id === item.id).slice(0, 2).map((r) => (
                    <p key={r.id} className="break-words text-xs text-amber-900">
                      <b>{r.name}</b> <span className="text-orange-500">{'★'.repeat(r.stars)}</span> {r.message}
                    </p>
                  ))}
                  {ratings[item.id]?.[1] > 2 && (
                    <button
                      onClick={() => setFeedback({ kind: 'review', item })}
                      className="text-xs font-semibold text-orange-700 underline"
                    >
                      See all reviews
                    </button>
                  )}
                  <div className="mt-2 flex flex-wrap gap-2">
                    {item.variants.map((v) => {
                      const inCart = lines.find((l) => l.variantId === v.id)
                      return (
                        <button
                          key={v.id}
                          disabled={!canOrder}
                          onClick={() =>
                            addLine({
                              variantId: v.id,
                              itemId: item.id,
                              name: item.name,
                              label: v.label,
                              price: v.price,
                            })
                          }
                          className={`rounded-full px-3 py-1 text-sm font-semibold transition ${
                            canOrder
                              ? 'bg-orange-500 text-white hover:bg-orange-600 active:scale-95'
                              : 'cursor-not-allowed bg-orange-100 text-orange-800/70'
                          }`}
                        >
                          {inCart && `${inCart.quantity} × `}
                          {v.label !== 'Regular' && `${v.label} `}₹{v.price}
                          {canOrder && ' +'}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {!menu && !error && <p className="mt-8 text-center text-amber-50">Loading menu...</p>}

        <p className="mt-8 text-center text-sm text-amber-100">Parcel charge: ₹10 extra per order</p>
      </main>

      {/* Cart bar at the bottom */}
      {itemCount > 0 && !cartOpen && (
        <div className="fixed inset-x-4 bottom-4 z-40 mx-auto max-w-md">
          <button
            onClick={() => setCartOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl bg-orange-500 px-5 py-4 font-bold text-white shadow-2xl hover:bg-orange-600"
          >
            <span>
              View cart · {itemCount} {itemCount === 1 ? 'item' : 'items'}
            </span>
            <span>₹{subtotal}</span>
          </button>
        </div>
      )}

      {feedback && <FeedbackModal {...feedback} onClose={() => setFeedback(null)} />}

      {cartOpen && currentBranch && (
        <CartPanel branch={currentBranch} onClose={() => setCartOpen(false)} />
      )}
    </div>
  )
}

export default App
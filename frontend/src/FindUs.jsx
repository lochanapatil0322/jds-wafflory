// If the owner sends an exact Google Maps link for a branch, paste it here
// (keyed by the branch name) and it will be used instead of the address search.
const MAP_OVERRIDES = {
  // 'Digha Station': 'https://maps.app.goo.gl/....',
  // 'Mindspace': 'https://maps.app.goo.gl/....',
}

const INSTAGRAM_URL = 'https://www.instagram.com/jd_wafflory'
const PHONE = '8169439642'

function mapLink(branch) {
  return (
    MAP_OVERRIDES[branch.name] ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(branch.address)}`
  )
}

// Instagram, WhatsApp and Call: shown in the top right corner of the page
export function ContactLinks() {
  const big =
    'rounded-full bg-white/25 px-4 py-2 text-base font-bold text-amber-50 shadow backdrop-blur-md transition hover:bg-white/40'

  return (
    <div className="flex flex-wrap justify-end gap-2">
      <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className={big}>
        📸 Instagram
      </a>
      <a href={`https://wa.me/91${PHONE}`} target="_blank" rel="noopener noreferrer" className={big}>
        💬 WhatsApp
      </a>
      <a href={`tel:+91${PHONE}`} className={big}>
        📞 Call<span className="hidden sm:inline"> {PHONE}</span>
      </a>
    </div>
  )
}

// The branch map buttons
export default function FindUs({ branches }) {
  const pill =
    'rounded-full bg-white/20 px-4 py-1.5 text-sm font-semibold text-amber-50 backdrop-blur-md transition hover:bg-white/30'

  return (
    <div className="mt-4 rounded-2xl bg-white/15 p-3 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="text-sm font-bold text-amber-50">Find us:</span>
        {branches.map((b) => (
          <a
            key={b.id}
            href={mapLink(b)}
            target="_blank"
            rel="noopener noreferrer"
            title={b.address}
            className={pill}
          >
            📍 {b.name}
          </a>
        ))}
      </div>
    </div>
  )
}
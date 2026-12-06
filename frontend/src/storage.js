// Small helpers for saving things on the customer's own phone.
// Storage can be blocked (for example in some private windows), so every call is guarded.

export function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage blocked or full: the app still works, it just cannot remember
  }
}

export function readString(key, fallback = '') {
  try {
    return localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}

export function writeString(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // see above
  }
}

export function removeKey(key) {
  try {
    localStorage.removeItem(key)
  } catch {
    // see above
  }
}
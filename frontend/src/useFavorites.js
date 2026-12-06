import { useCallback, useEffect, useState } from 'react'
import { readJSON, writeJSON } from './storage'

const KEY = 'favorites'

// Keeps the list of favourite item ids, saved on this phone only
export function useFavorites() {
  const [ids, setIds] = useState(() => {
    const saved = readJSON(KEY, [])
    // Never trust stored data: keep only whole numbers
    return Array.isArray(saved) ? saved.filter((n) => Number.isInteger(n)) : []
  })

  useEffect(() => {
    writeJSON(KEY, ids)
  }, [ids])

  const toggle = useCallback(
    (id) => setIds((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id])),
    [],
  )

  const isFavorite = (id) => ids.includes(id)

  return { ids, isFavorite, toggle }
}
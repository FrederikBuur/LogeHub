import { useEffect, useState } from 'react'
import type { MeyerGame } from './meyer'

const STORAGE_KEY = 'logehub:meyer'

function load(): MeyerGame | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
  } catch {
    return null
  }
}

/** The game in progress, or null. Kept in the browser, so it survives a reload or a locked phone. */
export function useMeyer() {
  const [game, setGame] = useState(load)

  useEffect(() => {
    try {
      if (game) localStorage.setItem(STORAGE_KEY, JSON.stringify(game))
      else localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Storage can be full or turned off. The game still works until the page is closed.
    }
  }, [game])

  return { game, setGame }
}

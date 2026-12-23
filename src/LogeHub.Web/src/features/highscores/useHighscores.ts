import { useCallback, useEffect, useRef, useState } from 'react'
import { getHighscores, setHighscore, type Highscore, type HighscoreGame } from '../../api/highscores'

export type Highscores = { status: 'loading' } | { status: 'error' } | { status: 'loaded'; list: Highscore[] }

/** A record that the API has not saved yet, kept per game and member, since a device can be shared. */
const unsavedKey = (game: HighscoreGame, memberId: string) => `logehub:${game}:unsaved:${memberId}`

function loadUnsaved(game: HighscoreGame, memberId: string): number {
  try {
    return Number(localStorage.getItem(unsavedKey(game, memberId))) || 0
  } catch {
    return 0
  }
}

function storeUnsaved(game: HighscoreGame, memberId: string, score: number) {
  try {
    if (score > 0) localStorage.setItem(unsavedKey(game, memberId), String(score))
    else localStorage.removeItem(unsavedKey(game, memberId))
  } catch {
    // Storage can be full or turned off. The record is then only kept until the page is closed.
  }
}

/**
 * The records in a game, and saving your own. A record that could not be saved is sent again
 * by `retry`, with the next record, or the next time the page is opened.
 */
export function useHighscores(game: HighscoreGame, memberId: string) {
  const [highscores, setHighscores] = useState<Highscores>({ status: 'loading' })
  const [saveFailed, setSaveFailed] = useState(false)
  const unsaved = useRef(0)
  /** Counts the requests, so a slow, older answer never replaces a newer one. */
  const requests = useRef(0)
  const shown = useRef(0)

  const send = useCallback(async () => {
    const request = ++requests.current
    const score = unsaved.current
    try {
      const list = await (score > 0 ? setHighscore(game, score) : getHighscores(game))
      if (score > 0 && unsaved.current === score) {
        unsaved.current = 0
        storeUnsaved(game, memberId, 0)
        setSaveFailed(false)
      }
      if (request > shown.current) {
        shown.current = request
        setHighscores({ status: 'loaded', list })
      }
    } catch {
      if (score > 0 && unsaved.current === score) setSaveFailed(true)
      setHighscores((previous) => (previous.status === 'loaded' ? previous : { status: 'error' }))
    }
  }, [game, memberId])

  useEffect(() => {
    unsaved.current = loadUnsaved(game, memberId)
    void send()
  }, [game, memberId, send])

  /** Saves the score if it beats what is known to be your record. The API has the last word. */
  const submit = useCallback(
    (score: number) => {
      if (score <= unsaved.current) return
      unsaved.current = score
      storeUnsaved(game, memberId, score)
      setSaveFailed(false)
      void send()
    },
    [game, memberId, send],
  )

  const retry = useCallback(() => {
    setSaveFailed(false)
    void send()
  }, [send])

  return { highscores, saveFailed, submit, retry }
}

import { useCallback, useEffect, useState } from 'react'
import { getJokes, type Joke } from '../../api/jokes'

export type Jokes = { status: 'loading' } | { status: 'error' } | { status: 'loaded'; jokes: Joke[] }

/** All jokes, for the tab and the evening popup. `reload` fetches again after a change and keeps showing the old list meanwhile. */
export function useJokes() {
  const [jokes, setJokes] = useState<Jokes>({ status: 'loading' })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    getJokes()
      .then((list) => !cancelled && setJokes({ status: 'loaded', jokes: list }))
      .catch(() => !cancelled && setJokes((previous) => (previous.status === 'loaded' ? previous : { status: 'error' })))
    return () => {
      cancelled = true
    }
  }, [version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return { jokes, reload }
}

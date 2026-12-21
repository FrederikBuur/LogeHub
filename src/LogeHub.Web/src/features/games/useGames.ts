import { useCallback, useEffect, useState } from 'react'
import { getGame, getGames, type Game, type GameSummary } from '../../api/games'

export type Games = { status: 'loading' } | { status: 'error' } | { status: 'loaded'; games: GameSummary[] }

/** All games for the list. `reload` fetches again after a change and keeps showing the old list meanwhile. */
export function useGames() {
  const [games, setGames] = useState<Games>({ status: 'loading' })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    getGames()
      .then((list) => !cancelled && setGames({ status: 'loaded', games: list }))
      .catch(() => !cancelled && setGames((previous) => (previous.status === 'loaded' ? previous : { status: 'error' })))
    return () => {
      cancelled = true
    }
  }, [version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return { games, reload }
}

export type GameState = { status: 'loading' } | { status: 'error' } | { status: 'not-found' } | { status: 'loaded'; game: Game }

/** One game with its rules. The list leaves the rules out, so the popup fetches the game itself. */
export function useGame(id: string) {
  const [state, setState] = useState<GameState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    getGame(id)
      .then((game) => !cancelled && setState({ status: 'loaded', game }))
      .catch((e) => !cancelled && setState({ status: e?.status === 404 ? 'not-found' : 'error' }))
    return () => {
      cancelled = true
    }
  }, [id])

  return state
}

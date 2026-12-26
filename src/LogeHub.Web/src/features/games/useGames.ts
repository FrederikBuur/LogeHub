import { useEffect, useState } from 'react'
import { getGame, getGames, type Game, type GameSummary } from '../../api/games'
import { useFetched, type Fetched } from '../../lib/useFetched'

export type Games = Fetched<{ games: GameSummary[] }>

const fetchGames = async () => ({ games: await getGames() })

/** All games for the list. `reload` fetches again after a change and keeps showing the old list meanwhile. */
export function useGames() {
  const { state: games, reload } = useFetched(fetchGames)
  return { games, reload }
}

type GameState = { status: 'loading' } | { status: 'error' } | { status: 'not-found' } | { status: 'loaded'; game: Game }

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

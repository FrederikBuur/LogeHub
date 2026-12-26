import { getJokes, type Joke } from '../../api/jokes'
import { useFetched, type Fetched } from '../../lib/useFetched'

export type Jokes = Fetched<{ jokes: Joke[] }>

const fetchJokes = async () => ({ jokes: await getJokes() })

/** All jokes, for the tab and the evening popup. `reload` fetches again after a change and keeps showing the old list meanwhile. */
export function useJokes() {
  const { state: jokes, reload } = useFetched(fetchJokes)
  return { jokes, reload }
}

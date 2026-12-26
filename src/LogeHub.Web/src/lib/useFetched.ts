import { useCallback, useEffect, useState } from 'react'

export type Fetched<T> = { status: 'loading' } | { status: 'error' } | ({ status: 'loaded' } & T)

/**
 * Data from the API. `reload` fetches again after a change and keeps showing the old data meanwhile, also if it fails.
 * `fetchData` must stay the same function between renders.
 */
export function useFetched<T extends object>(fetchData: () => Promise<T>) {
  const [state, setState] = useState<Fetched<T>>({ status: 'loading' })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    fetchData()
      .then((data) => !cancelled && setState({ status: 'loaded', ...data }))
      .catch(() => !cancelled && setState((previous) => (previous.status === 'loaded' ? previous : { status: 'error' })))
    return () => {
      cancelled = true
    }
  }, [fetchData, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return { state, reload }
}

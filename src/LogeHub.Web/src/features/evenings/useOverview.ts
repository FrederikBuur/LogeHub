import { useCallback, useEffect, useState } from 'react'
import { getEvenings, type Evening } from '../../api/evenings'
import { getRotation, type Rotation } from '../../api/rotation'

export type Overview =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'loaded'; evenings: Evening[]; rotation: Rotation }

/**
 * All evenings and the rotation, shared by the table and the pages below it.
 * `reload` fetches again after a change and keeps showing the old data meanwhile.
 */
export function useOverview() {
  const [overview, setOverview] = useState<Overview>({ status: 'loading' })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    Promise.all([getEvenings(), getRotation()])
      .then(([evenings, rotation]) => !cancelled && setOverview({ status: 'loaded', evenings, rotation }))
      .catch(() => !cancelled && setOverview((previous) => (previous.status === 'loaded' ? previous : { status: 'error' })))
    return () => {
      cancelled = true
    }
  }, [version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return { overview, reload }
}

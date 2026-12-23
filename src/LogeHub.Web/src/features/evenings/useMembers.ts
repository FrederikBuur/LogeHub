import { useCallback, useEffect, useState } from 'react'
import { getMembers, type Member } from '../../api/members'

export type Members = { status: 'loading' } | { status: 'error' } | { status: 'loaded'; members: Member[] }

/** The members to choose from in the forms and in Meyer. Fetched with the page, so a form opens at its full size. */
export function useMembers() {
  const [members, setMembers] = useState<Members>({ status: 'loading' })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    getMembers()
      .then((list) => !cancelled && setMembers({ status: 'loaded', members: list }))
      .catch(() => !cancelled && setMembers((previous) => (previous.status === 'loaded' ? previous : { status: 'error' })))
    return () => {
      cancelled = true
    }
  }, [version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return { members, reload }
}

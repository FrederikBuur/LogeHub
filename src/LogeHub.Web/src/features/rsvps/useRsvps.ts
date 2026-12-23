import { useCallback, useEffect, useState } from 'react'
import { getRsvps, type EveningRsvps, type RsvpMember } from '../../api/rsvps'

export type Rsvps = { status: 'loading' } | { status: 'error' } | { status: 'loaded'; evenings: EveningRsvps[] }

/** Who is coming to the evenings and events ahead, and the answers to past ones. `reload` fetches again after a change and keeps showing the old answers meanwhile. */
export function useRsvps() {
  const [rsvps, setRsvps] = useState<Rsvps>({ status: 'loading' })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    getRsvps()
      .then((evenings) => !cancelled && setRsvps({ status: 'loaded', evenings }))
      .catch(() => !cancelled && setRsvps((previous) => (previous.status === 'loaded' ? previous : { status: 'error' })))
    return () => {
      cancelled = true
    }
  }, [version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return { rsvps, reload }
}

/** The members' statuses for one evening or event, or undefined when they are not loaded. */
export const membersFor = (rsvps: Rsvps, eveningId: string): RsvpMember[] | undefined =>
  rsvps.status === 'loaded' ? rsvps.evenings.find((e) => e.eveningId === eveningId)?.members : undefined

/** The host counts as coming. */
export const isComing = (member: RsvpMember) => member.status === 'host' || member.status === 'coming'

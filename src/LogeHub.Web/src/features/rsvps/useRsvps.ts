import { getRsvps, type EveningRsvps, type RsvpMember } from '../../api/rsvps'
import { useFetched, type Fetched } from '../../lib/useFetched'

export type Rsvps = Fetched<{ evenings: EveningRsvps[] }>

const fetchRsvps = async () => ({ evenings: await getRsvps() })

/** Who is coming to the evenings and events ahead, and the answers to past ones. `reload` fetches again after a change and keeps showing the old answers meanwhile. */
export function useRsvps() {
  const { state: rsvps, reload } = useFetched(fetchRsvps)
  return { rsvps, reload }
}

/** The members' statuses for one evening or event, or undefined when they are not loaded. */
export const membersFor = (rsvps: Rsvps, eveningId: string): RsvpMember[] | undefined =>
  rsvps.status === 'loaded' ? rsvps.evenings.find((e) => e.eveningId === eveningId)?.members : undefined

/** The host counts as coming. */
export const isComing = (member: RsvpMember) => member.status === 'host' || member.status === 'coming'

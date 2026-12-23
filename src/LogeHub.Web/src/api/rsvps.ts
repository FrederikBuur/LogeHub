import { apiFetch } from './client'

/** The host is coming without answering. */
export type RsvpStatus = 'host' | 'coming' | 'not_coming' | 'no_answer'

export type RsvpMember = { id: string; name: string; status: RsvpStatus }

/** Every member's status for one evening or event. */
export type EveningRsvps = { eveningId: string; members: RsvpMember[] }

/** For the evenings and events from today onwards, and the past ones that someone answered. */
export const getRsvps = () => apiFetch<EveningRsvps[]>('/api/rsvps')

/** Sets your own answer. */
export const setRsvp = (eveningId: string, coming: boolean) =>
  apiFetch<void>(`/api/rsvps/${eveningId}`, { method: 'PUT', body: JSON.stringify({ coming }) })

import { apiFetch } from './client'
import type { Member } from './members'

type EveningBase = {
  id: string
  /** `YYYY-MM-DD`. */
  date: string
}

/** A lodge evening in a season. */
export type LodgeEvening = EveningBase & {
  type: 'evening'
  /** Null when there is none, or when it is a secret from you (see `themeHidden`). */
  theme: string | null
  /** The host keeps the theme secret until the day after the evening. */
  themeHidden: boolean
  season: number
  host: Member
}

/** Something the lodge does outside the seasons, e.g. a Christmas dinner. */
export type LodgeEvent = EveningBase & {
  type: 'event'
  name: string
  place: string | null
}

/** Evenings and events share one list, one per date. See docs/features/events.md. */
export type Evening = LodgeEvening | LodgeEvent

export type EveningType = Evening['type']

export type LodgeEveningInput = {
  type: 'evening'
  date: string | null
  hostMemberId: string | null
  /** Leave null when you may not set the theme: an update then keeps it. */
  theme: string | null
  season: number | null
}

export type LodgeEventInput = {
  type: 'event'
  date: string | null
  name: string
  place: string
}

export type EveningInput = LodgeEveningInput | LodgeEventInput

/** The theme as shown in the UI. */
export function themeLabel(evening: LodgeEvening) {
  if (evening.themeHidden) return 'Hemmeligt tema'
  return evening.theme ?? 'Intet tema endnu'
}

/** All evenings and events, ordered by date. */
export const getEvenings = () => apiFetch<Evening[]>('/api/evenings')

export const createEvening = (input: EveningInput) =>
  apiFetch<Evening>('/api/evenings', { method: 'POST', body: JSON.stringify(input) })

export const updateEvening = (id: string, input: EveningInput) =>
  apiFetch<Evening>(`/api/evenings/${id}`, { method: 'PUT', body: JSON.stringify(input) })

export const deleteEvening = (id: string) => apiFetch<void>(`/api/evenings/${id}`, { method: 'DELETE' })

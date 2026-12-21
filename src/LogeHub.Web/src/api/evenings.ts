import { apiFetch } from './client'
import type { Member } from './members'

export type Evening = {
  id: string
  /** `YYYY-MM-DD`. */
  date: string
  /** Null when there is none, or when it is a secret from you (see `themeHidden`). */
  theme: string | null
  /** The host keeps the theme secret until the day after the evening. */
  themeHidden: boolean
  season: number
  host: Member
}

export type EveningInput = {
  date: string | null
  hostMemberId: string | null
  /** Leave null when you may not set the theme: an update then keeps it. */
  theme: string | null
  season: number | null
}

/** The theme as shown in the UI. */
export function themeLabel(evening: Evening) {
  if (evening.themeHidden) return 'Hemmeligt tema'
  return evening.theme ?? 'Intet tema endnu'
}

/** All evenings, ordered by date. */
export const getEvenings = () => apiFetch<Evening[]>('/api/evenings')

export const getEvening = (id: string) => apiFetch<Evening>(`/api/evenings/${id}`)

export const createEvening = (input: EveningInput) =>
  apiFetch<Evening>('/api/evenings', { method: 'POST', body: JSON.stringify(input) })

export const updateEvening = (id: string, input: EveningInput) =>
  apiFetch<Evening>(`/api/evenings/${id}`, { method: 'PUT', body: JSON.stringify(input) })

export const deleteEvening = (id: string) => apiFetch<void>(`/api/evenings/${id}`, { method: 'DELETE' })

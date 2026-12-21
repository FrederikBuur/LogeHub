import { apiFetch } from './client'
import type { Member } from './members'

export type Evening = {
  id: string
  /** `YYYY-MM-DD`. */
  date: string
  theme: string
  season: number
  host: Member
}

export type EveningInput = {
  date: string | null
  hostMemberId: string | null
  theme: string
  season: number | null
}

/** All evenings, ordered by date. */
export const getEvenings = () => apiFetch<Evening[]>('/api/evenings')

export const getEvening = (id: string) => apiFetch<Evening>(`/api/evenings/${id}`)

export const createEvening = (input: EveningInput) =>
  apiFetch<Evening>('/api/evenings', { method: 'POST', body: JSON.stringify(input) })

export const updateEvening = (id: string, input: EveningInput) =>
  apiFetch<Evening>(`/api/evenings/${id}`, { method: 'PUT', body: JSON.stringify(input) })

export const deleteEvening = (id: string) => apiFetch<void>(`/api/evenings/${id}`, { method: 'DELETE' })

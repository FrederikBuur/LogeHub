import { apiFetch } from './client'
import type { Member } from './members'

/** A joke said during an evening or an event. */
export type Joke = {
  id: string
  /** The evening or event. Its date and theme come from the evenings. */
  eveningId: string
  /** Plain text; line breaks are kept. */
  text: string
  saidBy: Member | null
}

export type JokeInput = {
  eveningId: string | null
  text: string
  saidByMemberId: string | null
}

/** All jokes, oldest first. */
export const getJokes = () => apiFetch<Joke[]>('/api/jokes')

export const createJoke = (input: JokeInput) => apiFetch<Joke>('/api/jokes', { method: 'POST', body: JSON.stringify(input) })

export const updateJoke = (id: string, input: JokeInput) =>
  apiFetch<Joke>(`/api/jokes/${id}`, { method: 'PUT', body: JSON.stringify(input) })

export const deleteJoke = (id: string) => apiFetch<void>(`/api/jokes/${id}`, { method: 'DELETE' })

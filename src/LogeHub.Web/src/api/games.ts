import { apiFetch } from './client'
import type { Member } from './members'

/** A game in the list, without its rules. */
export type GameSummary = {
  id: string
  name: string
  /** Free text, e.g. "2-6". */
  players: string | null
}

export type Game = GameSummary & {
  /** Plain text; line breaks are kept. */
  rules: string
  /** ISO timestamp of the last change. */
  updatedAt: string
  updatedBy: Member
}

export type GameInput = {
  name: string
  players: string
  rules: string
}

/** All games, sorted by name. */
export const getGames = () => apiFetch<GameSummary[]>('/api/games')

export const getGame = (id: string) => apiFetch<Game>(`/api/games/${id}`)

export const createGame = (input: GameInput) =>
  apiFetch<Game>('/api/games', { method: 'POST', body: JSON.stringify(input) })

export const updateGame = (id: string, input: GameInput) =>
  apiFetch<Game>(`/api/games/${id}`, { method: 'PUT', body: JSON.stringify(input) })

export const deleteGame = (id: string) => apiFetch<void>(`/api/games/${id}`, { method: 'DELETE' })

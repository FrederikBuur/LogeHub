import { apiFetch } from './client'
import type { HighscoreGame } from './highscores'

/** The games that can be played on the site. */
export type PlayableGame = HighscoreGame | 'meyer'

/**
 * Counts one play of a game for each of the members. The game never waits for it:
 * if it fails, that play is not counted, and nobody is told.
 */
export function countGamePlay(game: PlayableGame, memberIds: string[]) {
  apiFetch<void>(`/api/game-plays/${game}`, { method: 'POST', body: JSON.stringify({ memberIds }) }).catch(() => {})
}

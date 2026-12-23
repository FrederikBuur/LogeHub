import { apiFetch } from './client'
import type { Member } from './members'

/** The games with highscores. In 'runner' ("Hjem fra Logen") and 'hook' ("Agent på krogen") the score is the distance in metres. */
export type HighscoreGame = 'runner' | 'hook'

export type Highscore = { member: Member; score: number; achievedAt: string }

/** The members' records, best first. Members without one are left out. */
export const getHighscores = (game: HighscoreGame) => apiFetch<Highscore[]>(`/api/highscores/${game}`)

/** Sends your own score, which is only saved if it beats your record. Returns the records as they are afterwards. */
export const setHighscore = (game: HighscoreGame, score: number) =>
  apiFetch<Highscore[]>(`/api/highscores/${game}`, { method: 'PUT', body: JSON.stringify({ score }) })

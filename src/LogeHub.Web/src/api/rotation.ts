import { apiFetch } from './client'

export type RotationStatus = 'held' | 'planned' | 'not_held'

export type Rotation = {
  /** The current season: the highest season on any evening. */
  season: number
  /** The default season for a new evening. */
  nextEveningSeason: number
  members: { id: string; name: string; status: RotationStatus }[]
}

export const getRotation = () => apiFetch<Rotation>('/api/rotation')

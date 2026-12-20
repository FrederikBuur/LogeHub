import { apiFetch } from './client'

export type Photo = {
  name: string
  /** Signed Supabase Storage URL, valid for 1 hour. */
  url: string
}

export const getPhotos = () => apiFetch<{ photos: Photo[] }>('/api/photos').then((r) => r.photos)

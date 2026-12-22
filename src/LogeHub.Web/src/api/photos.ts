import { apiFetch } from './client'

export type Photo = {
  name: string
  /** Signed Supabase Storage URL, valid for 1 hour. */
  url: string
}

/** All photos, newest first. */
export const getPhotos = () => apiFetch<{ photos: Photo[] }>('/api/photos').then((r) => r.photos)

/** Adds one photo. Shrink it first, see lib/shrinkPhoto.ts. */
export const addPhoto = (jpeg: Blob) =>
  apiFetch<Photo>('/api/photos', { method: 'POST', body: jpeg, headers: { 'Content-Type': 'image/jpeg' } })

export const deletePhoto = (name: string) =>
  apiFetch<void>(`/api/photos/${encodeURIComponent(name)}`, { method: 'DELETE' })

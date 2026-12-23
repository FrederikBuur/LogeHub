import { apiFetch } from './client'

export type Photo = {
  name: string
  /** Signed Supabase Storage URL, valid for 1 hour. */
  url: string
  /** The small version for the grid and the cups, signed like `url`. Null when there is none yet. */
  smallUrl: string | null
}

/** All photos, newest first. */
export const getPhotos = () => apiFetch<{ photos: Photo[] }>('/api/photos').then((r) => r.photos)

/** Adds one photo. Shrink it first, see lib/shrinkPhoto.ts. */
export const addPhoto = (jpeg: Blob) =>
  apiFetch<Photo>('/api/photos', { method: 'POST', body: jpeg, headers: { 'Content-Type': 'image/jpeg' } })

/** Saves the small version of a photo. Make it first, see lib/shrinkPhoto.ts. */
export const saveSmallPhoto = (name: string, jpeg: Blob) =>
  apiFetch<{ smallUrl: string }>(`/api/photos/${encodeURIComponent(name)}/small`, {
    method: 'PUT',
    body: jpeg,
    headers: { 'Content-Type': 'image/jpeg' },
  }).then((r) => r.smallUrl)

export const deletePhoto = (name: string) =>
  apiFetch<void>(`/api/photos/${encodeURIComponent(name)}`, { method: 'DELETE' })

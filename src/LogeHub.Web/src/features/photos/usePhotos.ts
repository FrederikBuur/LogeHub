import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '../../api/client'
import { addPhoto, deletePhoto, getPhotos, saveSmallPhoto, type Photo } from '../../api/photos'
import { makeSmallPhoto, shrinkPhoto } from '../../lib/shrinkPhoto'

/** Signed URLs are valid for 1 hour; fetch new ones well before that. */
const REFRESH_INTERVAL_MS = 45 * 60 * 1000

export type Photos = { status: 'loading' } | { status: 'error' } | { status: 'loaded'; photos: Photo[] }

export type Upload =
  | { status: 'uploading'; current: number; total: number }
  /** `unreadable` files are not images the browser can read; `failed` ones could not be sent. */
  | { status: 'done'; added: number; unreadable: number; failed: number }

/** The photos for the cups and the "Billeder" tab, newest first, with adding and deleting. */
export function usePhotos() {
  const [photos, setPhotos] = useState<Photos>({ status: 'loading' })
  const [upload, setUpload] = useState<Upload | null>(null)

  // Load the photos, and fetch new signed URLs before the old ones expire.
  useEffect(() => {
    let cancelled = false
    const load = () =>
      getPhotos()
        .then((list) => !cancelled && setPhotos({ status: 'loaded', photos: list }))
        // Keep showing what we have if a refresh fails.
        .catch(() => !cancelled && setPhotos((previous) => (previous.status === 'loaded' ? previous : { status: 'error' })))

    load()
    const refresh = setInterval(load, REFRESH_INTERVAL_MS)
    return () => {
      cancelled = true
      clearInterval(refresh)
    }
  }, [])

  // Added and deleted photos change the list here instead of fetching it again: that would give
  // every photo a new URL, and the browser would download them all again.
  const change = useCallback(
    (update: (photos: Photo[]) => Photo[]) =>
      setPhotos((previous) => (previous.status === 'loaded' ? { ...previous, photos: update(previous.photos) } : previous)),
    [],
  )

  /** Adds the files one at a time. One that fails does not stop the others. */
  const add = useCallback(
    async (files: File[]) => {
      const result = { added: 0, unreadable: 0, failed: 0 }
      for (const [index, file] of files.entries()) {
        setUpload({ status: 'uploading', current: index + 1, total: files.length })
        const jpeg = await shrinkPhoto(file).catch(() => null)
        if (!jpeg) {
          result.unreadable++
          continue
        }
        try {
          const added = await addPhoto(jpeg)
          result.added++
          // Without a small version the full photo is shown, and "Billeder" tries again later.
          const smallUrl = await makeSmallPhoto(jpeg)
            .then((small) => saveSmallPhoto(added.name, small))
            .catch(() => null)
          const photo = { ...added, smallUrl }
          change((list) => [photo, ...list.filter((p) => p.name !== photo.name)])
        } catch {
          result.failed++
        }
      }
      setUpload({ status: 'done', ...result })
    },
    [change],
  )

  // The photos that got, or failed to get, a small version since the page was loaded.
  const tried = useRef(new Set<string>())
  /**
   * Makes the small versions that are missing, one at a time. The list keeps showing the full photos, which are
   * loaded already; the small ones are used from the next visit. A failure is not shown, since the next visit tries again.
   */
  const addMissingSmall = useCallback(async (list: Photo[], signal: AbortSignal) => {
    for (const photo of list) {
      if (signal.aborted) return
      if (photo.smallUrl || tried.current.has(photo.name)) continue
      tried.current.add(photo.name)
      try {
        const response = await fetch(photo.url)
        if (response.ok) await saveSmallPhoto(photo.name, await makeSmallPhoto(await response.blob()))
      } catch {
        // See above.
      }
    }
  }, [])

  const remove = useCallback(
    async (name: string) => {
      try {
        await deletePhoto(name)
      } catch (e) {
        // Already deleted by someone else: then it only has to go from the list here.
        if (!(e instanceof ApiError && e.status === 404)) throw e
      }
      change((list) => list.filter((p) => p.name !== name))
    },
    [change],
  )

  return { photos, upload, add, remove, addMissingSmall }
}

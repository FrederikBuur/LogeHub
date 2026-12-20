import { useEffect, useRef, useState } from 'react'
import { getPhotos, type Photo } from '../../api/photos'
import { PhotoDialog } from './PhotoDialog'

const TILE_COUNT = 6
const SWAP_INTERVAL_MS = 4_000
/** Signed URLs are valid for 1 hour; fetch new ones well before that. */
const REFRESH_INTERVAL_MS = 45 * 60 * 1000

/** A tile shows `current`, fading in over `previous`. Both are photo names. */
type Tile = { current: string; previous?: string }

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'loaded'; photos: Photo[]; tiles: Tile[] }

const randomIndex = (length: number) => Math.floor(Math.random() * length)

function shuffle<T>(items: T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/**
 * A grid of photos where one random tile fades to a photo that is not showing every few seconds.
 * The new photo is loaded before the fade starts.
 */
export function PhotoMosaic() {
  const [state, setState] = useState<State>({ status: 'loading' })
  /** The photo shown large. A copy, so it stays put when its tile swaps. */
  const [openPhoto, setOpenPhoto] = useState<Photo | null>(null)
  const lastSwappedTile = useRef<number | null>(null)
  const swapping = useRef(false)
  const stateRef = useRef(state)
  useEffect(() => {
    stateRef.current = state
  }, [state])

  // Load the photos, and fetch new signed URLs before the old ones expire. Tiles keep their photos.
  useEffect(() => {
    let cancelled = false
    const load = () =>
      getPhotos()
        .then((photos) => {
          if (cancelled) return
          setState((previous) =>
            previous.status === 'loaded'
              ? { ...previous, photos }
              : {
                  status: 'loaded',
                  photos,
                  tiles: shuffle(photos)
                    .slice(0, TILE_COUNT)
                    .map((p) => ({ current: p.name })),
                },
          )
        })
        .catch(() => {
          // Keep showing what we have if a refresh fails.
          if (!cancelled) setState((previous) => (previous.status === 'loaded' ? previous : { status: 'error' }))
        })

    load()
    const refresh = setInterval(load, REFRESH_INTERVAL_MS)
    return () => {
      cancelled = true
      clearInterval(refresh)
    }
  }, [])

  const loaded = state.status === 'loaded' ? state : null
  const canSwap = loaded !== null && loaded.photos.length > loaded.tiles.length

  useEffect(() => {
    if (!canSwap) return
    let cancelled = false

    const swap = () => {
      const current = stateRef.current
      if (swapping.current || current.status !== 'loaded') return

      const { photos, tiles } = current
      const showing = new Set(tiles.map((t) => t.current))
      const candidates = photos.filter((p) => !showing.has(p.name))
      if (candidates.length === 0) return

      let tileIndex = randomIndex(tiles.length)
      if (tileIndex === lastSwappedTile.current && tiles.length > 1) {
        tileIndex = (tileIndex + 1) % tiles.length
      }
      const next = candidates[randomIndex(candidates.length)]

      swapping.current = true
      const image = new Image()
      image.src = next.url
      image
        .decode()
        .then(
          () => true,
          () => false, // A photo that fails to load is skipped rather than shown.
        )
        .then((ok) => {
          swapping.current = false
          if (cancelled || !ok) return
          lastSwappedTile.current = tileIndex
          setState((latest) => {
            if (latest.status !== 'loaded' || latest.tiles.some((t) => t.current === next.name)) return latest
            const newTiles = latest.tiles.map((tile, i) =>
              i === tileIndex ? { current: next.name, previous: tile.current } : tile,
            )
            return { ...latest, tiles: newTiles }
          })
        })
    }

    const timer = setInterval(swap, SWAP_INTERVAL_MS)
    return () => {
      cancelled = true
      swapping.current = false
      clearInterval(timer)
    }
  }, [canSwap])

  if (state.status === 'loading') return null
  if (state.status === 'error') return <p className="error">Billederne kunne ikke hentes.</p>
  if (state.tiles.length === 0) return <p>Ingen billeder endnu.</p>

  const urls = new Map(state.photos.map((p) => [p.name, p.url]))

  return (
    <>
      <div className="mosaic">
        {state.tiles.map((tile, i) => {
          const previousUrl = tile.previous && urls.get(tile.previous)
          const currentUrl = urls.get(tile.current)
          return (
            <button
              type="button"
              className="mosaic-tile"
              key={i}
              aria-label="Vis billedet stort"
              disabled={!currentUrl}
              onClick={() => currentUrl && setOpenPhoto({ name: tile.current, url: currentUrl })}
            >
              {previousUrl && <TilePhoto url={previousUrl} />}
              {currentUrl && <TilePhoto key={tile.current} url={currentUrl} fadeIn />}
            </button>
          )
        })}
      </div>
      {openPhoto && <PhotoDialog photo={openPhoto} onClose={() => setOpenPhoto(null)} />}
    </>
  )
}

/**
 * The whole photo in its own aspect ratio, centred in the square tile. A blurred, cropped copy of
 * the same photo fills the space around it.
 */
function TilePhoto({ url, fadeIn = false }: { url: string; fadeIn?: boolean }) {
  return (
    <div className={fadeIn ? 'mosaic-photo mosaic-fade-in' : 'mosaic-photo'}>
      <img className="mosaic-backdrop" src={url} alt="" aria-hidden="true" />
      <img className="mosaic-image" src={url} alt="" />
    </div>
  )
}

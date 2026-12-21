import { useEffect, useRef, useState, type ReactNode } from 'react'
import { getPhotos, type Photo } from '../../api/photos'
import { CUP_COUNT, PongTable } from '../../components/pong/PongTable'
import { usePongThrow } from '../../components/pong/usePongThrow'
import { PhotoDialog } from './PhotoDialog'

const SWAP_INTERVAL_MS = 4_000
/** Signed URLs are valid for 1 hour; fetch new ones well before that. */
const REFRESH_INTERVAL_MS = 45 * 60 * 1000

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'loaded'; photos: Photo[]; cups: string[] }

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
 * The home page as the lodge's own beer pong table seen from above. Six cups in the rack each hold a photo.
 * Every few seconds a ball is thrown from the near end into a cup, and that cup gets a photo that
 * is not showing yet. Clicking a cup opens its photo large.
 */
export function PhotoTable({ nearEnd, header, below }: { nearEnd: ReactNode; header?: ReactNode; below?: ReactNode }) {
  const [state, setState] = useState<State>({ status: 'loading' })
  /** The photo shown large. A copy, so it stays put when its cup gets a new photo. */
  const [openPhoto, setOpenPhoto] = useState<Photo | null>(null)
  const stateRef = useRef(state)
  useEffect(() => {
    stateRef.current = state
  }, [state])

  const pong = usePongThrow()
  const { throwBall } = pong
  const lastCup = useRef<number | null>(null)
  const throwing = useRef(false)

  // Load the photos, and fetch new signed URLs before the old ones expire. Cups keep their photos.
  useEffect(() => {
    let cancelled = false
    const load = () =>
      getPhotos()
        .then((photos) => {
          if (cancelled) return
          setState((previous) =>
            previous.status === 'loaded'
              ? { ...previous, photos }
              : { status: 'loaded', photos, cups: shuffle(photos).slice(0, CUP_COUNT).map((p) => p.name) },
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

  const canSwap = state.status === 'loaded' && state.photos.length > state.cups.length

  useEffect(() => {
    if (!canSwap) return
    let cancelled = false

    const putInCup = (cupIndex: number, name: string) =>
      setState((latest) => {
        if (latest.status !== 'loaded' || latest.cups.includes(name)) return latest
        const cups = latest.cups.map((current, i) => (i === cupIndex ? name : current))
        return { ...latest, cups }
      })

    const swap = async () => {
      const current = stateRef.current
      if (throwing.current || current.status !== 'loaded') return

      const showing = new Set(current.cups)
      const candidates = current.photos.filter((p) => !showing.has(p.name))
      if (candidates.length === 0) return

      let cupIndex = randomIndex(current.cups.length)
      if (cupIndex === lastCup.current && current.cups.length > 1) {
        cupIndex = (cupIndex + 1) % current.cups.length
      }
      const next = candidates[randomIndex(candidates.length)]

      throwing.current = true
      try {
        // Load the new photo first, so it is ready the moment the ball lands.
        const image = new Image()
        image.src = next.url
        const loaded = await image.decode().then(
          () => true,
          () => false, // A photo that fails to load is skipped rather than shown.
        )
        if (cancelled || !loaded) return

        await throwBall(cupIndex)
        if (cancelled) return

        lastCup.current = cupIndex
        putInCup(cupIndex, next.name)
      } finally {
        throwing.current = false
      }
    }

    const timer = setInterval(swap, SWAP_INTERVAL_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [canSwap, throwBall])

  const urls = new Map(state.status === 'loaded' ? state.photos.map((p) => [p.name, p.url]) : [])
  const cups = state.status === 'loaded' ? state.cups : []

  let message: string | null = null
  if (state.status === 'error') message = 'Billederne kunne ikke hentes.'
  if (state.status === 'loaded' && state.cups.length === 0) message = 'Ingen billeder endnu.'

  return (
    <PongTable
      pong={pong}
      rackLabel="Billeder fra tidligere aftener"
      rackMessage={message && <p className="pong-message">{message}</p>}
      renderCup={(index, ref) => {
        const name = cups[index]
        const url = name ? urls.get(name) : undefined
        return (
          <button
            type="button"
            className="pong-cup"
            ref={ref}
            disabled={!url}
            aria-label={url ? 'Vis billedet stort' : undefined}
            onClick={() => url && setOpenPhoto({ name, url })}
          >
            {url && <img key={name} className="pong-cup-photo" src={url} alt="" />}
          </button>
        )
      }}
      nearEnd={nearEnd}
      header={header}
      below={below}
    >
      {openPhoto && <PhotoDialog photo={openPhoto} onClose={() => setOpenPhoto(null)} />}
    </PongTable>
  )
}

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { getPhotos, type Photo } from '../../api/photos'
import { PhotoDialog } from './PhotoDialog'

/** The classic beer pong rack: rows of 3, 2 and 1 cups. */
const RACK_ROWS = [3, 2, 1]
const CUP_COUNT = RACK_ROWS.reduce((sum, n) => sum + n, 0)
const SWAP_INTERVAL_MS = 4_000
const THROW_MS = 750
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

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * The landing page as the lodge's own beer pong table seen from above. Six cups in the rack each hold a photo.
 * Every few seconds a ball is thrown from the near end into a cup, and that cup gets a photo that
 * is not showing yet. Clicking a cup opens its photo large.
 */
export function PongTable({ nearEnd }: { nearEnd: ReactNode }) {
  const [state, setState] = useState<State>({ status: 'loading' })
  /** The photo shown large. A copy, so it stays put when its cup gets a new photo. */
  const [openPhoto, setOpenPhoto] = useState<Photo | null>(null)
  const stateRef = useRef(state)
  useEffect(() => {
    stateRef.current = state
  }, [state])

  const tableRef = useRef<HTMLDivElement>(null)
  const ballRef = useRef<HTMLDivElement>(null)
  const cupRefs = useRef<(HTMLButtonElement | null)[]>([])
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

    /** Throws the ball from the near end of the table into the cup, in an arc. */
    const throwBall = async (cupIndex: number) => {
      const table = tableRef.current
      const ball = ballRef.current
      const cup = cupRefs.current[cupIndex]
      if (!table || !ball || !cup || prefersReducedMotion()) return

      const tableBox = table.getBoundingClientRect()
      const ballBox = ball.getBoundingClientRect()
      const cupBox = cup.getBoundingClientRect()
      const dx = cupBox.left + cupBox.width / 2 - (ballBox.left + ballBox.width / 2)
      const dy = cupBox.top + cupBox.height / 2 - (ballBox.top + ballBox.height / 2)
      // Seen from above, height reads as size: the ball grows towards the top of its arc.
      const peak = Math.min(2.2, 1.4 + Math.hypot(dx, dy) / Math.max(tableBox.width, tableBox.height))

      const flight = ball.animate(
        [
          { transform: 'translate(0, 0) scale(1)', opacity: 1, offset: 0 },
          { transform: `translate(${dx * 0.5}px, ${dy * 0.5}px) scale(${peak})`, opacity: 1, offset: 0.5 },
          { transform: `translate(${dx}px, ${dy}px) scale(0.55)`, opacity: 1, offset: 0.92 },
          { transform: `translate(${dx}px, ${dy}px) scale(0.3)`, opacity: 0, offset: 1 },
        ],
        { duration: THROW_MS, easing: 'cubic-bezier(0.33, 0, 0.25, 1)' },
      )
      await flight.finished.catch(() => undefined)

      cup.animate(
        [
          { boxShadow: '0 0 0 0 rgb(255 255 255 / 0.7)' },
          { boxShadow: '0 0 0 1.25rem rgb(255 255 255 / 0)' },
        ],
        { duration: 500, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
      )
    }

    const timer = setInterval(swap, SWAP_INTERVAL_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [canSwap])

  const urls = new Map(state.status === 'loaded' ? state.photos.map((p) => [p.name, p.url]) : [])
  const cups = state.status === 'loaded' ? state.cups : []

  let message: string | null = null
  if (state.status === 'error') message = 'Billederne kunne ikke hentes.'
  if (state.status === 'loaded' && state.cups.length === 0) message = 'Ingen billeder endnu.'

  let cupIndex = 0
  return (
    <div className="pong-table" ref={tableRef}>
      <div className="pong-rack" aria-label="Billeder fra tidligere aftener">
        <svg className="pong-triangle pong-triangle-down" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polygon points="0,0 100,0 50,100" vectorEffect="non-scaling-stroke" />
        </svg>
        <svg className="pong-triangle pong-triangle-across" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polygon points="100,0 100,100 0,50" vectorEffect="non-scaling-stroke" />
        </svg>
        {RACK_ROWS.map((size, row) => (
          <div className="pong-rack-row" key={row}>
            {Array.from({ length: size }, () => {
              const index = cupIndex++
              const name = cups[index]
              const url = name ? urls.get(name) : undefined
              return (
                <button
                  type="button"
                  className="pong-cup"
                  key={index}
                  ref={(element) => {
                    cupRefs.current[index] = element
                  }}
                  disabled={!url}
                  aria-label={url ? 'Vis billedet stort' : undefined}
                  onClick={() => url && setOpenPhoto({ name, url })}
                >
                  {url && <img key={name} className="pong-cup-photo" src={url} alt="" />}
                </button>
              )
            })}
          </div>
        ))}
        {message && <p className="pong-message">{message}</p>}
      </div>

      <svg className="pong-banner" viewBox="0 -5 430 130" aria-hidden="true">
        <defs>
          {/* One full wave, dipping on the left and rising on the right, with straight ends. The top and bottom edges are the centre line moved up and down. */}
          <path
            id="pong-banner-shape"
            d="M 15 28 C 45 35, 75 44, 98 44 C 175 44, 250 7, 327 7 C 365 7, 395 15, 415 26 L 415 96 C 395 85, 365 77, 327 77 C 250 77, 175 114, 98 114 C 75 114, 45 105, 15 98 Z"
          />
          <path id="pong-banner-centre" d="M 15 63 C 45 70, 75 79, 98 79 C 175 79, 250 42, 327 42 C 365 42, 395 50, 415 61" />
        </defs>
        <use href="#pong-banner-shape" className="pong-banner-shadow" />
        <use href="#pong-banner-shape" className="pong-banner-outline" />
        <use href="#pong-banner-shape" className="pong-banner-rim" />
        <use href="#pong-banner-shape" className="pong-banner-band" />
        <text className="pong-banner-text" dominantBaseline="central">
          <textPath href="#pong-banner-centre" startOffset="50%" textAnchor="middle">
            Logen
          </textPath>
        </text>
      </svg>

      <div className="pong-near-end">
        {nearEnd}
        <div className="pong-ball" ref={ballRef} aria-hidden="true" />
      </div>

      {openPhoto && <PhotoDialog photo={openPhoto} onClose={() => setOpenPhoto(null)} />}
    </div>
  )
}

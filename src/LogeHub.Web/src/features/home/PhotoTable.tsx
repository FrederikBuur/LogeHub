import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Photo } from '../../api/photos'
import { Beer } from '../../components/pong/Beer'
import { CUP_COUNT, PongTable } from '../../components/pong/PongTable'
import { usePongThrow } from '../../components/pong/usePongThrow'
import type { Photos } from '../photos/usePhotos'
import { PhotoDialog } from './PhotoDialog'

const SWAP_INTERVAL_MS = 4_000

const randomIndex = (length: number) => Math.floor(Math.random() * length)

function shuffle<T>(items: T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** A photo in a cup. Shows once it has loaded; until then the beer below it does. */
function CupPhoto({ url }: { url: string }) {
  const [loaded, setLoaded] = useState(false)
  return <img className="pong-cup-photo" src={url} alt="" hidden={!loaded} onLoad={() => setLoaded(true)} />
}

type Props = { photos: Photos; nearEnd: ReactNode; header?: ReactNode; below?: ReactNode }

/**
 * The home page as the lodge's own beer pong table seen from above. Six cups in the rack each hold a photo,
 * or beer until it has loaded.
 * Every few seconds a ball is thrown from the near end into a cup, and that cup gets a photo that
 * is not showing yet. Clicking a cup opens its photo large.
 */
export function PhotoTable({ photos, nearEnd, header, below }: Props) {
  /** The names of the photos in the cups. */
  const [cups, setCups] = useState<string[]>([])
  /** The photo shown large. A copy, so it stays put when its cup gets a new photo. */
  const [openPhoto, setOpenPhoto] = useState<Photo | null>(null)
  const latest = useRef({ photos, cups })
  useEffect(() => {
    latest.current = { photos, cups }
  }, [photos, cups])

  const pong = usePongThrow()
  const { throwBall } = pong
  const lastCup = useRef<number | null>(null)
  const throwing = useRef(false)

  // Fill the cups when the photos arrive, and refill a cup whose photo was deleted. The others keep theirs.
  useEffect(() => {
    if (photos.status !== 'loaded') return
    setCups((current) => {
      const names = new Set(photos.photos.map((p) => p.name))
      const unused = shuffle([...names].filter((name) => !current.includes(name)))
      const kept = current.map((name) => (names.has(name) ? name : unused.pop())).filter((name) => name !== undefined)
      return [...kept, ...unused.slice(0, CUP_COUNT - kept.length)]
    })
  }, [photos])

  const canSwap = photos.status === 'loaded' && cups.length > 0 && photos.photos.length > cups.length

  useEffect(() => {
    if (!canSwap) return
    let cancelled = false

    const putInCup = (cupIndex: number, name: string) =>
      setCups((current) => {
        // The photo may have been deleted while the ball was in the air.
        const { photos } = latest.current
        const exists = photos.status === 'loaded' && photos.photos.some((p) => p.name === name)
        if (!exists || current.includes(name)) return current
        return current.map((old, i) => (i === cupIndex ? name : old))
      })

    const swap = async () => {
      const { photos, cups } = latest.current
      if (throwing.current || photos.status !== 'loaded') return

      const showing = new Set(cups)
      const candidates = photos.photos.filter((p) => !showing.has(p.name))
      if (candidates.length === 0) return

      let cupIndex = randomIndex(cups.length)
      if (cupIndex === lastCup.current && cups.length > 1) {
        cupIndex = (cupIndex + 1) % cups.length
      }
      const next = candidates[randomIndex(candidates.length)]

      throwing.current = true
      try {
        // Load the new photo first, so it is ready the moment the ball lands.
        const image = new Image()
        image.src = next.smallUrl ?? next.url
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

  const byName = new Map(photos.status === 'loaded' ? photos.photos.map((p) => [p.name, p]) : [])

  let message: string | null = null
  if (photos.status === 'error') message = 'Billederne kunne ikke hentes.'
  if (photos.status === 'loaded' && photos.photos.length === 0) message = 'Ingen billeder endnu.'

  return (
    <PongTable
      pong={pong}
      rackLabel="Billeder fra tidligere aftener"
      rackMessage={message && <p className="pong-message">{message}</p>}
      renderCup={(index, ref) => {
        const name = cups[index]
        const photo = name ? byName.get(name) : undefined
        return (
          <button
            type="button"
            className="pong-cup"
            ref={ref}
            disabled={!photo}
            aria-label={photo ? 'Vis billedet stort' : undefined}
            onClick={() => photo && setOpenPhoto(photo)}
          >
            <Beer />
            {photo && <CupPhoto key={name} url={photo.smallUrl ?? photo.url} />}
          </button>
        )
      }}
      nearEnd={nearEnd}
      header={header}
      below={below}
    >
      {openPhoto && <PhotoDialog photos={[openPhoto]} onClose={() => setOpenPhoto(null)} />}
    </PongTable>
  )
}

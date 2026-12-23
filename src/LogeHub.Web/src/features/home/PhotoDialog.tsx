import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import type { Photo } from '../../api/photos'
import { ChevronIcon, CrossIcon } from '../../components/icons'
import { useModal } from '../../lib/useModal'

/** The space between two photos while one replaces the other, in pixels. */
const GAP = 24
/** How far a finger moves before it is a swipe, in pixels. */
const SWIPE_START = 8
/** A swipe this fast, in pixels per millisecond, counts however short it is. */
const FLICK = 0.11
const MAX_SLIDE_MS = 320

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

type Swipe = {
  pointerId: number
  startX: number
  startY: number
  /** Where the row was when the finger landed: not 0 if it was still sliding. */
  offset: number
  axis: 'x' | 'y' | 'none' | null
  /** The latest positions, to tell how fast the finger moves when it lets go. */
  trail: { x: number; y: number; t: number }[]
}

type Props = {
  /** The photos to browse. A copy, so they stay put while the ones behind the popup change. */
  photos: Photo[]
  start?: number
  onClose: () => void
  /** With this it also has "Slet", which the caller confirms. */
  onDelete?: (index: number) => void
}

/**
 * Shows a photo large, filling the screen. With more than one it changes photo with a swipe, the arrow keys or
 * the arrow buttons. Closes with the cross, Escape, a press outside the photo or a swipe down.
 * See docs/features/photo-browsing.md.
 */
export function PhotoDialog({ photos, start = 0, onClose, onDelete }: Props) {
  const { ref, onClose: onDialogClose } = useModal(onClose)
  const [index, setIndex] = useState(start)
  const row = useRef<HTMLDivElement>(null)
  const backdrop = useRef<HTMLDivElement>(null)
  const swipe = useRef<Swipe | null>(null)
  const swiped = useRef(false)
  const last = photos.length - 1

  /**
   * Moves the row: to a photo, plus an offset while a finger holds it. The position is written straight to the
   * element, so it follows the finger without rendering, and a slide can be caught on its way.
   */
  function move(to: number, x = 0, y = 0, ms = 0) {
    if (!row.current || !backdrop.current) return
    row.current.style.transition = ms ? `transform ${ms}ms var(--ease-out)` : 'none'
    row.current.style.transform = `translate(calc(${-to * 100}% + ${x - to * GAP}px), ${y}px)`
    backdrop.current.style.transition = ms ? `opacity ${ms}ms var(--ease-out)` : 'none'
    backdrop.current.style.opacity = String(1 - Math.min(0.7, Math.abs(y) / window.innerHeight))
  }

  // Before the first paint, so the row starts at the right photo.
  useLayoutEffect(() => move(start), [start])

  function show(to: number, ms = 0) {
    const next = Math.max(0, Math.min(last, to))
    setIndex(next)
    move(next, 0, 0, reducedMotion() ? 0 : ms)
  }

  // The keys change photo at once: they are often pressed many times in a row.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'ArrowLeft') show(index - 1)
      if (event.key === 'ArrowRight') show(index + 1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  // Zoomed in, a finger moves around in the photo, so the browser gets the touches back.
  const [zoomed, setZoomed] = useState(false)
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const update = () => setZoomed(viewport.scale > 1.01)
    viewport.addEventListener('resize', update)
    return () => viewport.removeEventListener('resize', update)
  }, [])

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    swiped.current = false
    if (event.pointerType === 'mouse' || zoomed) return
    if (!event.isPrimary) {
      // A second finger: a pinch, not a swipe.
      if (swipe.current) {
        swipe.current = null
        show(index, MAX_SLIDE_MS)
      }
      return
    }
    const width = event.currentTarget.clientWidth + GAP
    const offset = new DOMMatrix(getComputedStyle(row.current!).transform).m41 + index * width
    swipe.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offset,
      // Caught while sliding: it is already a swipe sideways.
      axis: Math.abs(offset) > 1 ? 'x' : null,
      trail: [{ x: event.clientX, y: event.clientY, t: event.timeStamp }],
    }
    if (Math.abs(offset) > 1) move(index, offset)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function handlePointerMove(event: PointerEvent) {
    const current = swipe.current
    if (current?.pointerId !== event.pointerId) return
    const dx = event.clientX - current.startX
    const dy = event.clientY - current.startY
    if (!current.axis) {
      if (Math.hypot(dx, dy) < SWIPE_START) return
      current.axis = Math.abs(dx) > Math.abs(dy) ? (last > 0 ? 'x' : 'none') : dy > 0 ? 'y' : 'none'
      // Start from here, so the photo does not jump by the distance it took to tell.
      current.startX = event.clientX
      current.startY = event.clientY
    }
    swiped.current = true
    current.trail = [...current.trail.filter((p) => event.timeStamp - p.t < 80), { x: event.clientX, y: event.clientY, t: event.timeStamp }]
    if (current.axis === 'x') {
      const x = current.offset + event.clientX - current.startX
      const pastTheEnd = (index === 0 && x > 0) || (index === last && x < 0)
      move(index, pastTheEnd ? x / 3 : x)
    }
    if (current.axis === 'y') move(index, 0, Math.max(0, event.clientY - current.startY))
  }

  function handlePointerUp(event: PointerEvent) {
    const current = swipe.current
    if (current?.pointerId !== event.pointerId) return
    swipe.current = null
    const from = current.trail[0]
    const time = Math.max(1, event.timeStamp - from.t)

    if (current.axis === 'x') {
      const x = current.offset + event.clientX - current.startX
      const speed = (event.clientX - from.x) / time
      const flicked = Math.abs(speed) > FLICK
      // A flick decides by its direction, also back to where the swipe came from.
      const way = flicked ? (Math.sign(speed) === Math.sign(x) ? Math.sign(x) : 0) : Math.abs(x) > window.innerWidth * 0.4 ? Math.sign(x) : 0
      // A faster finger gives a faster slide, so it goes on at about the speed it was let go.
      const ms = flicked ? Math.max(180, Math.min(MAX_SLIDE_MS, window.innerWidth / Math.abs(speed))) : MAX_SLIDE_MS
      show(index - way, ms)
    } else if (current.axis === 'y') {
      const y = event.clientY - current.startY
      const speed = (event.clientY - from.y) / time
      if (speed > FLICK || (y > window.innerHeight * 0.2 && speed > -FLICK)) onClose()
      else show(index, MAX_SLIDE_MS)
    }
  }

  function handlePointerCancel() {
    if (!swipe.current) return
    swipe.current = null
    show(index, MAX_SLIDE_MS)
  }

  function handleClick(event: MouseEvent) {
    const onPhoto = (event.target as Element).closest('.photo-frame')
    if (!onPhoto && !swiped.current && !zoomed) onClose()
  }

  return (
    <dialog ref={ref} className="photo-dialog" aria-label="Billede" onClose={onDialogClose}>
      <div className="photo-dialog-backdrop" ref={backdrop} />
      <div
        className="photo-dialog-stage"
        style={{ touchAction: zoomed ? 'auto' : 'pinch-zoom' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onClick={handleClick}
      >
        <div className="photo-dialog-row" ref={row}>
          {photos.map((photo, i) => {
            const away = Math.abs(i - index)
            // One more on each side than the next and previous, so quick swipes never leave a hole.
            if (away > 2) return null
            return (
              <div
                key={photo.name}
                className="photo-dialog-slide"
                style={{ left: `calc(${i * 100}% + ${i * GAP}px)` }}
                aria-hidden={away > 0}
              >
                <LargePhoto photo={photo} full={away <= 1} />
              </div>
            )
          })}
        </div>
      </div>
      {last > 0 && (
        <p className="photo-dialog-place" role="status">
          {index + 1} af {photos.length}
        </p>
      )}
      <button type="button" className="photo-dialog-button photo-dialog-close" onClick={onClose} aria-label="Luk">
        <CrossIcon />
      </button>
      {index > 0 && (
        <button
          type="button"
          className="photo-dialog-button photo-dialog-previous"
          onClick={() => show(index - 1, MAX_SLIDE_MS)}
          aria-label="Forrige billede"
        >
          <ChevronIcon />
        </button>
      )}
      {index < last && (
        <button
          type="button"
          className="photo-dialog-button photo-dialog-next"
          onClick={() => show(index + 1, MAX_SLIDE_MS)}
          aria-label="Næste billede"
        >
          <ChevronIcon />
        </button>
      )}
      {onDelete && (
        <button type="button" className="pong-button pong-button-danger photo-dialog-delete" onClick={() => onDelete(index)}>
          Slet
        </button>
      )}
    </dialog>
  )
}

/** The small version, enlarged, with the full photo on top once it has loaded. Both have the same place and size. */
function LargePhoto({ photo, full }: { photo: Photo; full: boolean }) {
  const [ratio, setRatio] = useState<number | null>(null)
  const [loaded, setLoaded] = useState(false)
  const measure = (image: HTMLImageElement) => setRatio((current) => current ?? image.naturalWidth / image.naturalHeight)

  return (
    <div className="photo-frame" style={{ '--ratio': ratio ?? 1, visibility: ratio ? undefined : 'hidden' } as CSSProperties}>
      {photo.smallUrl && <img src={photo.smallUrl} alt="" draggable={false} onLoad={(e) => measure(e.currentTarget)} />}
      {(full || loaded) && (
        <img
          src={photo.url}
          alt=""
          draggable={false}
          // Not shown line by line as it arrives when there is a small version to look at.
          style={{ visibility: loaded || !photo.smallUrl ? undefined : 'hidden' }}
          onLoad={(e) => {
            measure(e.currentTarget)
            setLoaded(true)
          }}
        />
      )}
    </div>
  )
}

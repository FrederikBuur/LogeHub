import { useCallback, useRef } from 'react'

const THROW_MS = 750

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** The refs the pong table needs, and a throw of its ball into a cup. Pass the result to `PongTable`. */
export function usePongThrow() {
  const tableRef = useRef<HTMLDivElement>(null)
  const ballRef = useRef<HTMLDivElement>(null)
  const cupRefs = useRef<(HTMLElement | null)[]>([])

  /** Throws the ball from the near end of the table into the cup, in an arc. Does nothing with reduced motion. */
  const throwBall = useCallback(async (cupIndex: number) => {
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
      [{ boxShadow: '0 0 0 0 rgb(255 255 255 / 0.7)' }, { boxShadow: '0 0 0 1.25rem rgb(255 255 255 / 0)' }],
      { duration: 500, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    )
  }, [])

  return { tableRef, ballRef, cupRefs, throwBall }
}

export type PongThrow = ReturnType<typeof usePongThrow>

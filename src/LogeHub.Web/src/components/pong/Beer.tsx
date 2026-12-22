import { useLayoutEffect, useRef } from 'react'

const BUBBLES = 5

/** Beer in a cup, seen from above: it sways, the foam drifts and bubbles rise. Goes inside a `pong-cup`. */
export function Beer() {
  const ref = useRef<HTMLSpanElement>(null)

  // Every beer follows the page's clock, so it carries on without a jump when one page's table replaces another's.
  useLayoutEffect(() => {
    for (const animation of ref.current?.getAnimations({ subtree: true }) ?? []) animation.startTime = 0
  }, [])

  return (
    <span className="pong-beer" ref={ref} aria-hidden="true">
      {Array.from({ length: BUBBLES }, (_, i) => (
        <span className="pong-beer-bubble" key={i} />
      ))}
    </span>
  )
}

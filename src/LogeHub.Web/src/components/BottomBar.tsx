import { useEffect, useRef, type ReactNode } from 'react'
import './bottom-bar.css'

/** A bar along the bottom of the screen that asks for something. Show one at a time. */
export function BottomBar({ label, children }: { label: string; children: ReactNode }) {
  const barRef = useRef<HTMLElement>(null)

  // Tell the page how tall the bar is, so nothing ends up behind it.
  useEffect(() => {
    const bar = barRef.current
    if (!bar) return
    const root = document.documentElement
    const observer = new ResizeObserver(() => root.style.setProperty('--bottom-bar-height', `${bar.offsetHeight}px`))
    observer.observe(bar)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--bottom-bar-height')
    }
  }, [])

  return (
    <section className="bottom-bar" ref={barRef} aria-label={label}>
      {children}
    </section>
  )
}

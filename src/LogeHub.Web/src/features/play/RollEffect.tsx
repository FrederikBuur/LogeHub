import { useEffect, useRef, useState, type RefObject } from 'react'
import { effectMs, playParticles, type EffectKind } from './particles'

const words: Record<EffectKind, string> = {
  'boo-hoo': 'Bøh-hø!',
  pair: 'Power up!',
  'lille-meyer': 'Lille Meyer!',
  meyer: 'Meyer!',
}

/**
 * The show after a special roll, on top of the whole page. Clicks go through it, so nobody has to wait for it.
 * Decorative: what the roll means is written under the dice. Not shown when the device asks for reduced motion.
 */
export function RollEffect({ kind, table }: { kind: EffectKind; table: RefObject<HTMLElement | null> }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const word = useRef<HTMLElement>(null)
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!canvas.current || !table.current) return
    const box = table.current.getBoundingClientRect()
    // The word is centred on the table, which is not in the middle of a wide screen.
    if (word.current) Object.assign(word.current.style, { left: `${box.left}px`, width: `${box.width}px` })
    const stop = playParticles(canvas.current, kind, { x: box.left + box.width / 2, y: box.top + box.height / 2 })
    const timer = window.setTimeout(() => setDone(true), effectMs[kind])
    return () => {
      stop()
      window.clearTimeout(timer)
    }
  }, [kind, table])

  if (done) return null
  return (
    <div className={`effect effect-${kind}`} aria-hidden="true">
      <div className="effect-backdrop" />
      <canvas ref={canvas} />
      <strong className="effect-word" ref={word}>
        {[...words[kind]].map((letter, i) => (
          <span key={i} style={{ animationDelay: `${i * 70}ms` }}>
            {letter === ' ' ? '\u00a0' : letter}
          </span>
        ))}
      </strong>
    </div>
  )
}

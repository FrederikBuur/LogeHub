import { useEffect, useRef, type RefObject } from 'react'
import type { Roll } from './meyer'

/** How far a cube turns to show each face, in degrees: around X, then Y. */
const turnTo: Record<number, [number, number]> = { 1: [0, 0], 2: [-90, 0], 3: [0, -90], 4: [0, 90], 5: [90, 0], 6: [0, 180] }

/** Where the pips sit on each face, in a 3 by 3 grid. */
const pips: Record<number, [number, number][]> = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
}

const ROLL_MS = 1500

/** The throw, seen from above: height reads as size. The dice hit the table where `height` is 1. */
const bounces = [
  { offset: 0, way: 0, height: 2.1 },
  { offset: 0.34, way: 0.62, height: 1 },
  { offset: 0.5, way: 0.8, height: 1.45 },
  { offset: 0.66, way: 0.93, height: 1 },
  { offset: 0.76, way: 0.97, height: 1.14 },
  { offset: 0.86, way: 1, height: 1 },
  { offset: 1, way: 1, height: 1 },
]

type Props = {
  roll: Roll
  /** The dice are being thrown. They land on `roll`. */
  rolling: boolean
  onLanded: () => void
  /** Shakes when the dice hit it. */
  table: RefObject<HTMLElement | null>
}

/** Two dice thrown across the table, drawn as cubes with CSS. Decorative: the roll is written below them. */
export function Dice({ roll, rolling, onLanded, table }: Props) {
  const dice = useRef<HTMLDivElement>(null)
  const landed = useRef(onLanded)
  useEffect(() => {
    landed.current = onLanded
  }, [onLanded])

  useEffect(() => {
    if (!rolling || !dice.current) return
    const animations: Animation[] = []
    const animate = (element: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => {
      const animation = element.animate(frames, options)
      animations.push(animation)
      return animation
    }

    const reach = Math.min(window.innerWidth, 700)
    dice.current.querySelectorAll('.die').forEach((die, i) => {
      // Thrown from the player's end of the table, one from each side.
      const fromX = (i === 0 ? -0.75 : 0.6) * reach
      const fromY = 260 + i * 90
      animate(
        die,
        bounces.map(({ offset, way, height }) => ({
          offset,
          transform: `translate(${fromX * (1 - way)}px, ${fromY * (1 - way)}px) scale(${height})`,
          easing: height === 1 ? 'cubic-bezier(0.2, 0.6, 0.5, 1)' : 'cubic-bezier(0.5, 0, 0.8, 0.5)',
        })),
        { duration: ROLL_MS, delay: i * 70, fill: 'backwards' },
      )
      const [x, y] = turnTo[roll[i]]
      animate(
        die.querySelector('.die-cube')!,
        [
          { transform: `rotateX(${x + 1080}deg) rotateY(${y - 1080}deg) rotateZ(${i === 0 ? 540 : -540}deg)` },
          { transform: `rotateX(${x}deg) rotateY(${y}deg) rotateZ(0deg)` },
        ],
        { duration: ROLL_MS * 0.86, delay: i * 70, easing: 'cubic-bezier(0.2, 0.55, 0.35, 1)', fill: 'backwards' },
      )
      animate(
        die.querySelector('.die-shadow')!,
        bounces.map(({ offset, height }) => ({
          offset,
          transform: `translate(${(height - 1) * 2}rem, ${(height - 1) * 2.4}rem)`,
          opacity: 1.25 - height * 0.45,
        })),
        { duration: ROLL_MS, delay: i * 70, fill: 'backwards' },
      )
    })
    if (table.current) {
      for (const [bounce, size] of [[1, 7], [3, 3]]) {
        animate(
          table.current,
          [0, -1, 0.7, -0.4, 0].map((step) => ({ transform: `translate(${step * size * 0.5}px, ${step * size}px)` })),
          { duration: 200, delay: ROLL_MS * bounces[bounce].offset },
        )
      }
    }

    const timer = window.setTimeout(() => landed.current(), ROLL_MS + 70)
    return () => {
      window.clearTimeout(timer)
      animations.forEach((animation) => animation.cancel())
    }
  }, [rolling, roll, table])

  return (
    <div className="dice" ref={dice} aria-hidden="true">
      {roll.map((face, i) => (
        <div className="die" key={i}>
          <div className="die-shadow" />
          <div className="die-tilt">
            <div className="die-cube" style={{ transform: `rotateX(${turnTo[face][0]}deg) rotateY(${turnTo[face][1]}deg)` }}>
              {[1, 2, 3, 4, 5, 6].map((side) => (
                <svg key={side} className={`die-face die-face-${side}`} viewBox="0 0 60 60">
                  <rect width="60" height="60" rx="9" />
                  {pips[side].map(([x, y]) => (
                    <circle key={`${x}${y}`} cx={15 + x * 15} cy={15 + y * 15} r="5.5" />
                  ))}
                </svg>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

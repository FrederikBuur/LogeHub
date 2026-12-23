import { randomFrom } from '../highscores/random'

/**
 * The course in "ThaiTanic": the anchors, the milk and creme fraiche, and what is in the way, made up as the passenger swings.
 * Distances are in metres, and heights are above where the sea is at the start. The same seed always gives the
 * same course. See docs/features/grappling-hook.md.
 */

/** What the hook takes hold of. Only the looks differ. */
export type Anchor = { x: number; y: number; looks: 'mast' | 'funnel' | 'temple' | 'lantern' }

/** Takes some of the heat away. Only the looks differ. */
export type Cooler = { x: number; y: number; looks: 'milk' | 'creme-fraiche' }

export type Obstacle =
  /** Stands in the sea, with its top at `y`. */
  | { kind: 'iceberg'; x: number; y: number }
  /** A string of chilies hanging down to `y`. */
  | { kind: 'chilies'; x: number; y: number }
  /** An iceberg below a string of chilies. The opening between them glides up and down around `y`. */
  | { kind: 'gate'; x: number; y: number; opening: number; phase: number }
  /** Flies up and down around `y`. */
  | { kind: 'noodles'; x: number; y: number; phase: number }
  /** Flies in a circle around `x` and `y`. */
  | { kind: 'seagull'; x: number; y: number; phase: number }

const ANCHOR_LOOKS = ['mast', 'funnel', 'temple', 'lantern'] as const
const COOLER_LOOKS = ['milk', 'creme-fraiche'] as const

/** The passenger hangs here at the start, so the first swing ends at 0 metres. */
const FIRST_ANCHOR: Anchor = { x: -4, y: 9.5, looks: 'mast' }

const FIRST_COOLER_FROM = 40
const STILL_FROM = 120
const FLYING_FROM = 300
const GATES_FROM = 500

const GATE_SWING = 1.3
const GATE_SECONDS = 5
/** How far the noodles fly up and down, and the size of the seagull's circle. */
const NOODLE_SWING = 2.6
const SEAGULL_CIRCLE = 1.7
const FLYING_SECONDS = 3.2

/** From 0 at the start towards 1, which it never reaches: about a half after 550 m. */
const difficultyAt = (x: number) => 1 - Math.exp(-Math.max(x, 0) / 800)

/** The height of the sea when the passenger is here. The ship sinks, so it rises, but never above this limit. */
export const seaAt = (x: number) => 1.8 * difficultyAt(x)

/** How much heat is added per second, after swinging this many seconds. Never stops rising: slow at first (full in 40 seconds), full in 20 after half a minute, and in 8 after two minutes. */
export const heatingAt = (seconds: number) => (1 + seconds / 30) / 40

type Flying = Extract<Obstacle, { kind: 'noodles' | 'seagull' }>
type Gate = Extract<Obstacle, { kind: 'gate' }>

/** Where something flying is. Its path is always the same, so it can be timed. */
export function flyingAt(flying: Flying, time: number) {
  const angle = (time / FLYING_SECONDS) * Math.PI * 2 + flying.phase
  if (flying.kind === 'noodles') return { x: flying.x, y: flying.y + NOODLE_SWING * Math.sin(angle) }
  return { x: flying.x + SEAGULL_CIRCLE * Math.cos(angle), y: flying.y + SEAGULL_CIRCLE * Math.sin(angle) }
}

/** The lower and upper end of a gate's opening. */
export function openingAt(gate: Gate, time: number) {
  const middle = gate.y + GATE_SWING * Math.sin((time / GATE_SECONDS) * Math.PI * 2 + gate.phase)
  return { low: middle - gate.opening / 2, high: middle + gate.opening / 2 }
}

export type Course = {
  /** All in the order the passenger meets them. Grow with `extendTo`. */
  anchors: Anchor[]
  coolers: Cooler[]
  obstacles: Obstacle[]
  extendTo: (x: number) => void
}

export function createCourse(seed: number): Course {
  const random = randomFrom(seed)
  const between = (min: number, max: number) => min + (max - min) * random()
  const oneOf = <T>(options: readonly T[]) => options[Math.floor(random() * options.length)]
  const anchors: Anchor[] = [FIRST_ANCHOR]
  const coolers: Cooler[] = []
  const obstacles: Obstacle[] = []
  let nextCooler = FIRST_COOLER_FROM

  /** What stands between two anchors, if anything. */
  function addObstacle(x: number) {
    const difficulty = difficultyAt(x)
    if (x < STILL_FROM || random() > 0.4 + 0.4 * difficulty) return
    const phase = between(0, Math.PI * 2)
    if (x > GATES_FROM && random() < 0.25) {
      obstacles.push({ kind: 'gate', x, y: between(5.7, 6.7), opening: 6.5 - 1.8 * difficulty, phase })
    } else if (x > FLYING_FROM && random() < 0.4) {
      obstacles.push({ kind: random() < 0.5 ? 'noodles' : 'seagull', x, y: between(5.5, 7.5), phase })
    } else if (random() < 0.5) {
      obstacles.push({ kind: 'chilies', x, y: between(8.5, 9.5) - 1.8 * difficulty })
    } else {
      obstacles.push({ kind: 'iceberg', x, y: between(1.8, 2.8) + 2.2 * difficulty })
    }
  }

  function extendTo(x: number) {
    for (let last = anchors[anchors.length - 1]; last.x < x; last = anchors[anchors.length - 1]) {
      const difficulty = difficultyAt(last.x)
      const next: Anchor = {
        // Never even: now and then two stand close together.
        x: last.x + (random() < 0.2 ? between(4.5, 6.5) : between(7 + 2 * difficulty, 10 + 3 * difficulty)),
        y: 9.7 + between(-1, 1) * (0.7 + 1.4 * difficulty),
        looks: oneOf(ANCHOR_LOOKS),
      }
      anchors.push(next)
      if (next.x - last.x < 7) continue
      const spot = last.x + (next.x - last.x) * between(0.35, 0.65)
      if (spot > nextCooler) {
        coolers.push({ x: spot, y: between(4.5, 8.5), looks: oneOf(COOLER_LOOKS) })
        nextCooler = spot + between(35, 60)
      } else addObstacle(spot)
    }
  }

  return { anchors, coolers, obstacles, extendTo }
}

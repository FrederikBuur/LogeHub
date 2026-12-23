import { randomFrom } from '../highscores/random'

/**
 * The city in "Agent på krogen": the anchors and what is in the way, made up as the agent swings.
 * Distances are in metres, and heights are above the street. The same seed always gives the same city.
 * See docs/features/grappling-hook.md.
 */

/** What the hook takes hold of. Only the looks differ. */
export type Anchor = { x: number; y: number; looks: 'crane' | 'tower' | 'sign' | 'lamp' }

export type Obstacle =
  /** A beam from the sky down to `y`. */
  | { kind: 'laser-above'; x: number; y: number }
  /** A beam from the street up to `y`. */
  | { kind: 'laser-below'; x: number; y: number }
  /** A beam from the sky and one from the street. The opening between them glides up and down around `y`. */
  | { kind: 'laser-gate'; x: number; y: number; opening: number; phase: number }
  /** Flies up and down, or in a circle, around `x` and `y`. */
  | { kind: 'drone'; x: number; y: number; path: 'line' | 'circle'; phase: number }

const LOOKS = ['crane', 'tower', 'sign', 'lamp'] as const

/** The agent hangs here at the start, so the first swing ends at 0 metres. */
const FIRST_ANCHOR: Anchor = { x: -4, y: 9.5, looks: 'crane' }

const LASERS_FROM = 120
const DRONES_FROM = 300
const GATES_FROM = 500
const GATE_SWING = 1.3
const GATE_SECONDS = 5
/** How far a drone moves up and down in a line, and the size of its circle. */
export const DRONE_SWING = 2.6
export const DRONE_CIRCLE = 1.7
const DRONE_SECONDS = 3.2

/** From 0 at the start towards 1, which it never reaches: about a half after 550 m. */
const difficultyAt = (x: number) => 1 - Math.exp(-Math.max(x, 0) / 800)

/** Metres per second when the helicopter has flown this far. Never stops rising: 7 at the start, 11 after 500 m, 16 after 2 km. */
export const helicopterSpeedAt = (x: number) => 7 + 0.2 * Math.sqrt(Math.max(x, 0))

type Drone = Extract<Obstacle, { kind: 'drone' }>
type Gate = Extract<Obstacle, { kind: 'laser-gate' }>

/** Where a drone is. Its path is always the same, so it can be timed. */
export function droneAt(drone: Drone, time: number) {
  const angle = (time / DRONE_SECONDS) * Math.PI * 2 + drone.phase
  if (drone.path === 'line') return { x: drone.x, y: drone.y + DRONE_SWING * Math.sin(angle) }
  return { x: drone.x + DRONE_CIRCLE * Math.cos(angle), y: drone.y + DRONE_CIRCLE * Math.sin(angle) }
}

/** The lower and upper end of a gate's opening. */
export function openingAt(gate: Gate, time: number) {
  const middle = gate.y + GATE_SWING * Math.sin((time / GATE_SECONDS) * Math.PI * 2 + gate.phase)
  return { low: middle - gate.opening / 2, high: middle + gate.opening / 2 }
}

export type City = {
  /** Both in the order the agent meets them. Grow with `extendTo`. */
  anchors: Anchor[]
  obstacles: Obstacle[]
  extendTo: (x: number) => void
}

export function createCity(seed: number): City {
  const random = randomFrom(seed)
  const between = (min: number, max: number) => min + (max - min) * random()
  const anchors: Anchor[] = [FIRST_ANCHOR]
  const obstacles: Obstacle[] = []

  /** What stands between two anchors, if anything. */
  function addObstacle(x: number) {
    const difficulty = difficultyAt(x)
    if (x < LASERS_FROM || random() > 0.4 + 0.4 * difficulty) return
    const phase = between(0, Math.PI * 2)
    if (x > GATES_FROM && random() < 0.25) {
      obstacles.push({ kind: 'laser-gate', x, y: between(5.5, 6.5), opening: 6.5 - 1.8 * difficulty, phase })
    } else if (x > DRONES_FROM && random() < 0.4) {
      obstacles.push({ kind: 'drone', x, y: between(5, 7.5), path: random() < 0.5 ? 'line' : 'circle', phase })
    } else if (random() < 0.5) {
      obstacles.push({ kind: 'laser-above', x, y: between(8.5, 9.5) - 2.2 * difficulty })
    } else {
      obstacles.push({ kind: 'laser-below', x, y: between(1.5, 2.5) + 2.2 * difficulty })
    }
  }

  function extendTo(x: number) {
    for (let last = anchors[anchors.length - 1]; last.x < x; last = anchors[anchors.length - 1]) {
      const difficulty = difficultyAt(last.x)
      const next: Anchor = {
        // Never even: now and then two stand close together.
        x: last.x + (random() < 0.2 ? between(4.5, 6.5) : between(7 + 2 * difficulty, 10 + 3 * difficulty)),
        y: 9.5 + between(-1, 1) * (0.7 + 1.5 * difficulty),
        looks: LOOKS[Math.floor(random() * LOOKS.length)],
      }
      anchors.push(next)
      if (next.x - last.x > 7) addObstacle(last.x + (next.x - last.x) * between(0.35, 0.65))
    }
  }

  return { anchors, obstacles, extendTo }
}

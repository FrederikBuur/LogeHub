import { STEP } from '../highscores/step'
import { createCity, droneAt, helicopterSpeedAt, openingAt, type Anchor, type City, type Obstacle } from './city'

/**
 * The agent's movement, the rope and what ends a run, without drawing. Moves in fixed steps.
 * Distances are in metres and times in seconds. See docs/features/grappling-hook.md.
 */

/** Heavier than the real 9.8, so the agent has weight instead of floating. */
const GRAVITY = 27
export const AGENT_RADIUS = 0.45
/** Slightly smaller than it looks, so a near miss is a miss. */
const HIT_RADIUS = 0.35
export const DRONE_RADIUS = 0.6

/** How far the hook can fly. */
export const REACH = 10.5
/** How far above the agent an anchor must be. */
const ABOVE = 1.2
const SHORTEST_ROPE = 3
/** How fast the rope shortens, and how fast when the swing would otherwise touch the street. */
const REEL = 1.2
const REEL_TO_CLEAR = 9
const CLEARANCE = 1.6
/** Swinging forwards gives speed, up to this much, which rises through a run. */
const SWING_PUSH = 7
const swingSpeedAt = (x: number) => 13 + 0.1 * Math.sqrt(Math.max(x, 0))

const FIRST_ROPE = 5
const FIRST_ANGLE = 0.85

/** The helicopter is never further behind than this. */
const FURTHEST_BEHIND = 22

export type End = 'street' | 'laser' | 'drone' | 'helicopter'

export type Run = {
  city: City
  time: number
  x: number
  y: number
  speedX: number
  speedY: number
  /** What the agent swings from, and how long the rope is. */
  rope: { anchor: Anchor; length: number; since: number } | null
  /** The anchor the hook will take when pressing. */
  marked: Anchor | null
  holding: boolean
  /** Until the first press, the agent hangs on the first rope and the helicopter waits. */
  started: boolean
  /** The furthest the agent has been. */
  furthest: number
  /** The front of the helicopter. */
  helicopterX: number
  helicopterY: number
  /** What ended the run. The agent keeps falling for a while after it, for show. */
  crash: { how: End; time: number } | null
}

export function newRun(seed: number): Run {
  const city = createCity(seed)
  city.extendTo(40)
  const anchor = city.anchors[0]
  const x = anchor.x - Math.sin(FIRST_ANGLE) * FIRST_ROPE
  const y = anchor.y - Math.cos(FIRST_ANGLE) * FIRST_ROPE
  return {
    city,
    time: 0,
    x,
    y,
    speedX: 0,
    speedY: 0,
    rope: { anchor, length: FIRST_ROPE, since: -1 },
    marked: null,
    holding: false,
    started: false,
    furthest: 0,
    helicopterX: x - FURTHEST_BEHIND,
    helicopterY: 9,
    crash: null,
  }
}

export const metres = (run: Run) => Math.floor(run.furthest)

export function press(run: Run) {
  run.holding = true
  run.started = true
}

export function release(run: Run) {
  run.holding = false
  if (run.started) run.rope = null
}

/** The nearest anchor above and ahead that the hook can reach. */
function findAnchor(run: Run) {
  let nearest: Anchor | null = null
  let shortest = REACH
  for (const anchor of run.city.anchors) {
    if (anchor.x < run.x) continue
    if (anchor.x > run.x + REACH) break
    const distance = Math.hypot(anchor.x - run.x, anchor.y - run.y)
    if (anchor.y > run.y + ABOVE && distance < shortest) {
      nearest = anchor
      shortest = distance
    }
  }
  return nearest
}

function hits(run: Run, obstacle: Obstacle) {
  if (obstacle.kind === 'drone') {
    const drone = droneAt(obstacle, run.time)
    return Math.hypot(run.x - drone.x, run.y - drone.y) < HIT_RADIUS + DRONE_RADIUS
  }
  if (Math.abs(run.x - obstacle.x) > HIT_RADIUS) return false
  if (obstacle.kind === 'laser-gate') {
    const { low, high } = openingAt(obstacle, run.time)
    return run.y - HIT_RADIUS < low || run.y + HIT_RADIUS > high
  }
  return obstacle.kind === 'laser-above' ? run.y + HIT_RADIUS > obstacle.y : run.y - HIT_RADIUS < obstacle.y
}

/** Swings on the rope: it never gets longer, so the agent moves around the anchor. */
function swing(run: Run, rope: NonNullable<Run['rope']>) {
  if (run.started) {
    const tooLow = rope.anchor.y - rope.length < CLEARANCE
    rope.length = Math.max(rope.length - (tooLow ? REEL_TO_CLEAR : REEL) * STEP, SHORTEST_ROPE)
    const speed = Math.hypot(run.speedX, run.speedY)
    if (run.speedX > 0 && speed < swingSpeedAt(run.x)) {
      const push = (SWING_PUSH * STEP) / speed
      run.speedX += run.speedX * push
      run.speedY += run.speedY * push
    }
  }
  const outX = run.x - rope.anchor.x
  const outY = run.y - rope.anchor.y
  const distance = Math.hypot(outX, outY)
  if (distance <= rope.length) return
  const x = outX / distance
  const y = outY / distance
  run.x = rope.anchor.x + x * rope.length
  run.y = rope.anchor.y + y * rope.length
  const outwards = run.speedX * x + run.speedY * y
  if (outwards > 0) {
    run.speedX -= outwards * x
    run.speedY -= outwards * y
  }
}

/** Moves the run one `STEP` ahead. */
export function step(run: Run) {
  run.time += STEP

  if (run.crash) {
    if (run.crash.how === 'helicopter') return
    run.speedY -= GRAVITY * STEP
    run.x += run.speedX * STEP * 0.4
    run.y = Math.max(run.y + run.speedY * STEP, AGENT_RADIUS)
    if (run.y === AGENT_RADIUS) run.speedX *= 0.9
    return
  }

  run.city.extendTo(run.x + 40)
  run.speedY -= GRAVITY * STEP
  run.x += run.speedX * STEP
  run.y += run.speedY * STEP
  if (run.rope) swing(run, run.rope)

  run.marked = run.rope ? null : findAnchor(run)
  if (run.holding && run.marked) {
    const { x, y } = run.marked
    run.rope = { anchor: run.marked, length: Math.hypot(x - run.x, y - run.y), since: run.time }
    run.marked = null
  }

  run.furthest = Math.max(run.furthest, run.x)
  if (run.started) {
    run.helicopterX = Math.max(run.helicopterX + helicopterSpeedAt(run.helicopterX) * STEP, run.x - FURTHEST_BEHIND)
    run.helicopterY += (Math.max(run.y + 1.5, 4) - run.helicopterY) * STEP * 1.5
  }

  const how = endOf(run)
  if (how) {
    run.crash = { how, time: run.time }
    run.rope = null
    run.marked = null
    if (how !== 'street') run.speedY = Math.max(run.speedY, 2)
  }
}

function endOf(run: Run): End | null {
  if (run.y < AGENT_RADIUS) return 'street'
  if (run.helicopterX > run.x - AGENT_RADIUS) return 'helicopter'
  for (const obstacle of run.city.obstacles) {
    if (obstacle.x > run.x + 3) break
    if (obstacle.x > run.x - 3 && hits(run, obstacle)) return obstacle.kind === 'drone' ? 'drone' : 'laser'
  }
  return null
}

import { variation } from '../highscores/random'
import { STEP } from '../highscores/step'
import { createCourse, flyingAt, heatingAt, openingAt, seaAt, type Anchor, type Course, type Cooler, type Obstacle } from './course'

/**
 * The passenger's movement, the rope, the heat and what ends a run, without drawing. Moves in fixed steps.
 * Distances are in metres and times in seconds. See docs/features/grappling-hook.md.
 */

/** Heavier than the real 9.8, so the passenger has weight instead of floating. */
const GRAVITY = 27
export const BODY_RADIUS = 0.45
/** Slightly smaller than it looks, so a near miss is a miss. */
const HIT_RADIUS = 0.35
const FLYING_RADIUS = 0.6
const CHILI_WIDTH = 0.3
/** An iceberg gets this much lower for each metre from its top. */
export const ICE_SLOPE = 1.8
/** Generous, so one that looks taken is taken. */
const COOLER_RADIUS = 1.2
/** How much of the heat one takes away. */
const COOLING = 0.65

/** How far the hook can fly. */
export const REACH = 10.5
/** How far above the passenger an anchor must be. */
const ABOVE = 1.2
const SHORTEST_ROPE = 3
/** How fast the rope shortens, and how fast when the swing would otherwise touch the sea. */
const REEL = 1.2
const REEL_TO_CLEAR = 9
const CLEARANCE = 1.6
/** Swinging forwards gives speed, up to this much, which rises through a run. */
const SWING_PUSH = 7
const swingSpeedAt = (x: number) => 13 + 0.1 * Math.sqrt(Math.max(x, 0))

const FIRST_ROPE = 5
const FIRST_ANGLE = 0.85

/** How long a breath of fire lasts. They start 1 to 3 seconds apart. */
export const FIRE_SECONDS = 0.6
const FIRE_APART = [1, 3]

export type End = 'sea' | 'heat' | 'iceberg' | 'chilies' | 'noodles' | 'seagull'

export type Run = {
  course: Course
  time: number
  x: number
  y: number
  speedX: number
  speedY: number
  /** What the passenger swings from, and how long the rope is. */
  rope: { anchor: Anchor; length: number; since: number } | null
  /** The anchor the hook will take when pressing. */
  marked: Anchor | null
  holding: boolean
  /** Until the first press, the passenger hangs on the first rope and the heat does not rise. */
  started: boolean
  /** The furthest the passenger has been. */
  furthest: number
  /** Seconds since the first press. */
  swinging: number
  /** When the latest breath of fire started, or the next one will. Only for show. */
  fireAt: number
  /** From the chili: 0 is cool, and 1 ends the run. */
  heat: number
  /** The milk and creme fraiche already taken. */
  taken: Set<Cooler>
  /** When the last one was taken. */
  cooledAt: number
  /** What ended the run. The passenger keeps falling for a while after it, for show. */
  crash: { how: End; time: number } | null
}

export function newRun(seed: number): Run {
  const course = createCourse(seed)
  course.extendTo(40)
  const anchor = course.anchors[0]
  const x = anchor.x - Math.sin(FIRST_ANGLE) * FIRST_ROPE
  const y = anchor.y - Math.cos(FIRST_ANGLE) * FIRST_ROPE
  return {
    course,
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
    swinging: 0,
    // The seed makes the breaths differ from run to run.
    fireAt: 1 + variation(seed % 1000),
    heat: 0.1,
    taken: new Set(),
    cooledAt: -10,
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
  for (const anchor of run.course.anchors) {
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

/** What the passenger hits, if anything. A gate is hit as the iceberg or the chilies it is made of. */
function hitBy(run: Run, obstacle: Obstacle): End | null {
  if (obstacle.kind === 'noodles' || obstacle.kind === 'seagull') {
    const { x, y } = flyingAt(obstacle, run.time)
    return Math.hypot(run.x - x, run.y - y) < HIT_RADIUS + FLYING_RADIUS ? obstacle.kind : null
  }
  const away = Math.abs(run.x - obstacle.x)
  const { low, high } =
    obstacle.kind === 'gate'
      ? openingAt(obstacle, run.time)
      : { low: obstacle.kind === 'iceberg' ? obstacle.y : -Infinity, high: obstacle.kind === 'chilies' ? obstacle.y : Infinity }
  if (run.y - HIT_RADIUS < low - away * ICE_SLOPE) return 'iceberg'
  if (away < HIT_RADIUS + CHILI_WIDTH / 2 && run.y + HIT_RADIUS > high) return 'chilies'
  return null
}

/** Swings on the rope: it never gets longer, so the passenger moves around the anchor. */
function swing(run: Run, rope: NonNullable<Run['rope']>) {
  if (run.started) {
    const tooLow = rope.anchor.y - rope.length < seaAt(run.x) + CLEARANCE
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
    // Falls into the sea, and sinks slowly.
    const inSea = run.y < seaAt(run.furthest)
    run.speedY = inSea ? -0.8 : run.speedY - GRAVITY * STEP
    if (inSea) run.speedX *= 0.98
    run.x += run.speedX * STEP * 0.4
    run.y += run.speedY * STEP
    return
  }

  run.course.extendTo(run.x + 40)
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
    run.swinging += STEP
    run.heat += heatingAt(run.swinging) * STEP
  }
  const [shortest, longest] = FIRE_APART
  if (run.time > run.fireAt + FIRE_SECONDS) run.fireAt += shortest + (longest - shortest) * variation(run.fireAt)
  for (const cooler of run.course.coolers) {
    if (cooler.x > run.x + 2) break
    if (run.taken.has(cooler) || Math.hypot(cooler.x - run.x, cooler.y - run.y) > COOLER_RADIUS) continue
    run.taken.add(cooler)
    run.heat = Math.max(run.heat - COOLING, 0)
    run.cooledAt = run.time
  }

  const how = endOf(run)
  if (how) {
    run.crash = { how, time: run.time }
    run.rope = null
    run.marked = null
    if (how !== 'sea') run.speedY = Math.max(run.speedY, 5)
  }
}

function endOf(run: Run): End | null {
  if (run.y < seaAt(run.x) + BODY_RADIUS) return 'sea'
  if (run.heat >= 1) return 'heat'
  for (const obstacle of run.course.obstacles) {
    if (obstacle.x > run.x + 4) break
    if (obstacle.x < run.x - 4) continue
    const hit = hitBy(run, obstacle)
    if (hit) return hit
  }
  return null
}

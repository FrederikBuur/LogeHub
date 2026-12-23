/**
 * The course of "Hjem fra Logen": what stands on the tables, made up as the ball rolls.
 * Distances are in metres. The same seed always gives the same course. See docs/features/side-runner.md.
 */

export type Obstacle =
  /** One to three red cups side by side. */
  | { kind: 'cups'; x: number; width: number; count: number }
  /** The space between two tables. */
  | { kind: 'gap'; x: number; width: number }
  /** One to three beer crates side by side. The ball lands on them and rolls across. */
  | { kind: 'crates'; x: number; width: number; count: number }
  /** One to three low lamps side by side. The ball rolls under them. */
  | { kind: 'lamps'; x: number; width: number; count: number }
  /** A die tumbling towards the ball. They meet at `x`. */
  | { kind: 'die'; x: number; width: number }
  /** Another ball bouncing towards ours. They meet at `x`, where it is either `high`, so ours can roll under it, or low. */
  | { kind: 'bouncer'; x: number; width: number; high: boolean }
  /** Spilt beer, which makes the ball sticky. */
  | { kind: 'puddle'; x: number; width: number }

export const CUP_WIDTH = 0.9
export const CUP_HEIGHT = 1.1
export const CRATE_WIDTH = 1.6
export const CRATE_HEIGHT = 1
export const LAMP_WIDTH = 1.1
/** From the table up to the lamp. */
export const LAMP_BOTTOM = 1.2
export const DIE_SIZE = 0.9
export const BALL_RADIUS = 0.4
const PUDDLE_WIDTH = 2.5

const EMPTY_START = 30
/** Where each kind first turns up. Cups and gaps are there from the start. */
const CRATES_FROM = 60
const LAMPS_FROM = 100
const DICE_FROM = 160
const BOUNCERS_FROM = 230
const PUDDLES_FROM = 320

/** Metres per second after rolling this far. Never stops rising: 8 at the start, 11 after 100 m, 16 after 1 km, 20 after 2 km. */
export const speedAt = (x: number) => 8 + 0.26 * Math.sqrt(x)

/** From 0 at the start towards 1, which it never reaches: about a half after 700 m. */
const difficultyAt = (x: number) => 1 - Math.exp(-x / 1000)

/** How far dice and bouncing balls move for each metre the ball has left to where they meet. */
const ONCOMING_PACE = 0.35

/** The left side of a die or a bouncing ball when our ball is at `ballX`. */
export const oncomingX = (obstacle: Obstacle, ballX: number) => obstacle.x + (obstacle.x - ballX) * ONCOMING_PACE

/** The room they need behind the meeting place, so they move on a table from when they come into view. */
const ONCOMING_PATH = 4

const BOUNCE_HEIGHT = 2.6
const BOUNCE_SECONDS = 0.75

/** The height of a bouncing ball's lowest point when our ball is at `ballX`. */
export function bounceY(bouncer: Obstacle & { kind: 'bouncer' }, ballX: number) {
  const bounces = (bouncer.x - ballX) / (BOUNCE_SECONDS * speedAt(bouncer.x)) + (bouncer.high ? 0.5 : 0)
  const part = bounces - Math.floor(bounces)
  return BOUNCE_HEIGHT * 4 * part * (1 - part)
}

/** A small random number generator (mulberry32), since Math.random cannot be given a seed. */
function randomFrom(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

export type Course = {
  /** In the order the ball meets them. Grows with `extendTo`. */
  obstacles: Obstacle[]
  extendTo: (x: number) => void
}

export function createCourse(seed: number): Course {
  const random = randomFrom(seed)
  const between = (min: number, max: number) => min + (max - min) * random()
  const obstacles: Obstacle[] = []
  let nextX = EMPTY_START

  const cups = (x: number, count: number): Obstacle => ({ kind: 'cups', x, width: count * CUP_WIDTH, count })
  /** Gaps are measured in seconds of rolling, so they are as hard to jump at any speed. */
  const gap = (x: number, seconds: number): Obstacle => ({ kind: 'gap', x, width: seconds * speedAt(x) })

  /** Can be passed when the ball is sticky. */
  const easy = (x: number) => (random() < 0.6 ? cups(x, 1) : gap(x, between(0.2, 0.28)))

  function any(x: number): Obstacle {
    const difficulty = difficultyAt(x)
    // More and more often the ones that need a held jump. Three cups are too wide to jump at the lowest speeds.
    const hard = x > 100 && random() < 0.15 + 0.65 * difficulty
    const kinds: [number, () => Obstacle][] = [
      [3, () => cups(x, hard ? 3 : 1 + Math.floor(random() * 2))],
      [2.5, () => gap(x, hard ? between(0.36, 0.48) : between(0.2, 0.3))],
    ]
    const count = () => 1 + Math.floor(random() * 3)
    if (x > CRATES_FROM) {
      const crates = count()
      kinds.push([2, () => ({ kind: 'crates', x, width: crates * CRATE_WIDTH, count: crates })])
    }
    if (x > LAMPS_FROM) {
      const lamps = count()
      kinds.push([2, () => ({ kind: 'lamps', x, width: lamps * LAMP_WIDTH, count: lamps })])
    }
    if (x > DICE_FROM) kinds.push([1.5, () => ({ kind: 'die', x, width: DIE_SIZE })])
    if (x > BOUNCERS_FROM) kinds.push([2, () => ({ kind: 'bouncer', x, width: BALL_RADIUS * 2, high: random() < 0.5 })])
    if (x > PUDDLES_FROM) kinds.push([1 + difficulty, () => ({ kind: 'puddle', x, width: PUDDLE_WIDTH })])

    let pick = random() * kinds.reduce((sum, [weight]) => sum + weight, 0)
    return (kinds.find(([weight]) => (pick -= weight) < 0) ?? kinds[0])[1]()
  }

  /** The time from one obstacle to the next: sometimes right after each other, sometimes a long wait. */
  function pauseAfter(obstacle: Obstacle) {
    if (obstacle.kind === 'puddle') return between(0.35, 0.65)
    const difficulty = difficultyAt(obstacle.x)
    const roll = random()
    // The shortest still leaves time to land from the longest jump.
    if (roll < 0.25 + 0.3 * difficulty) return between(0.75, 0.95)
    if (roll < 0.8) return between(1, 1.6 - 0.3 * difficulty)
    return between(1.8, 2.9 - 0.7 * difficulty)
  }

  function extendTo(x: number) {
    while (nextX < x) {
      const previous = obstacles.at(-1)
      let obstacle = previous?.kind === 'puddle' ? easy(nextX) : any(nextX)
      // Seldom the same kind twice in a row.
      if (obstacle.kind === previous?.kind) obstacle = any(nextX)
      obstacles.push(obstacle)

      const end = obstacle.x + obstacle.width
      const oncoming = obstacle.kind === 'die' || obstacle.kind === 'bouncer'
      nextX = Math.max(end + pauseAfter(obstacle) * speedAt(end), oncoming ? end + ONCOMING_PATH : 0)
    }
  }

  return { obstacles, extendTo }
}

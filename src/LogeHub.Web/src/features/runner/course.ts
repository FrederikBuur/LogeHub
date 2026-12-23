/**
 * The course of "Hjem fra Logen": what stands on the tables, made up as the ball rolls.
 * Distances are in metres. The same seed always gives the same course. See docs/features/side-runner.md.
 */

export type Obstacle =
  /** One to three red cups side by side. */
  | { kind: 'cups'; x: number; width: number; count: number }
  /** The space between two tables. */
  | { kind: 'gap'; x: number; width: number }
  /** A die tumbling towards the ball. They meet at `x`. */
  | { kind: 'die'; x: number; width: number }
  /** Spilt beer, which makes the ball sticky. */
  | { kind: 'puddle'; x: number; width: number }

export const CUP_WIDTH = 0.9
export const CUP_HEIGHT = 1.1
export const DIE_SIZE = 0.9
const PUDDLE_WIDTH = 2.5

const EMPTY_START = 30
const DICE_FROM = 200
const PUDDLES_FROM = 400

/** Metres per second after rolling this far. Never stops rising: 8 at the start, 11 after 100 m, 16 after 1 km, 20 after 2 km. */
export const speedAt = (x: number) => 8 + 0.26 * Math.sqrt(x)

/** From 0 at the start towards 1, which it never reaches: about a half after 700 m. */
const difficultyAt = (x: number) => 1 - Math.exp(-x / 1000)

/** How far a die rolls for each metre the ball has left to where they meet. */
const DIE_PACE = 0.35

/** The die's left side when the ball is at `ballX`. */
export const dieX = (die: Obstacle, ballX: number) => die.x + (die.x - ballX) * DIE_PACE

/** The room a die needs behind the meeting place, so it rolls on a table from when it comes into view. */
const DIE_PATH = 4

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

  /** Can be passed with a short jump, or with a held one when the ball is sticky. */
  const easy = (x: number) => (random() < 0.6 ? cups(x, 1) : gap(x, between(0.28, 0.38)))

  function any(x: number): Obstacle {
    const difficulty = difficultyAt(x)
    const roll = random()
    if (x > PUDDLES_FROM && roll < 0.1 + 0.1 * difficulty) return { kind: 'puddle', x, width: PUDDLE_WIDTH }
    if (x > DICE_FROM && roll < 0.35) return { kind: 'die', x, width: DIE_SIZE }
    // The rest are gaps and cups, more and more often the ones that need a held jump.
    const hard = random() < 0.1 + 0.7 * difficulty
    if (roll < 0.65) return hard ? gap(x, between(0.5, 0.7)) : gap(x, between(0.28, 0.38))
    return cups(x, hard ? 3 : 1 + Math.floor(random() * 2))
  }

  function extendTo(x: number) {
    while (nextX < x) {
      const previous = obstacles.at(-1)
      const sticky = previous?.kind === 'puddle'
      const obstacle = sticky ? easy(nextX) : any(nextX)
      obstacles.push(obstacle)

      const end = obstacle.x + obstacle.width
      const speed = speedAt(end)
      const difficulty = difficultyAt(end)
      // The pause is in seconds too, and gets shorter. There is always time to land from the longest jump.
      const pause = obstacle.kind === 'puddle' ? between(0.4, 0.7) : between(1.3 - 0.35 * difficulty, 2.2 - 1.05 * difficulty)
      nextX = Math.max(end + pause * speed, obstacle.kind === 'die' ? end + DIE_PATH : 0)
    }
  }

  return { obstacles, extendTo }
}

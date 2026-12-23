import { STEP } from '../highscores/step'
import { CUP_HEIGHT, DIE_SIZE, createCourse, dieX, speedAt, type Course, type Obstacle } from './course'

/**
 * The ball's movement and collisions, without drawing. Moves in fixed steps, so the game is the same on every screen.
 * Distances are in metres and times in seconds. See docs/features/side-runner.md.
 */

export const BALL_RADIUS = 0.4
/** Slightly smaller than it looks, so a near miss is a miss. */
const HIT_RADIUS = 0.32
/** Cups are narrower at the bottom, and dice have round corners. */
const HIT_INSET = 0.1

const JUMP_SPEED = 11
const GRAVITY = 38
/** Holding the jump makes the ball rise more slowly, and so higher. */
const HELD_GRAVITY = 19
const STICKY_JUMP = 0.7
const STICKY_SECONDS = 1
/** A press just before landing still jumps when the ball lands. */
const EARLY_PRESS = 0.12
/** The ball can still jump this long after rolling over an edge. */
const LATE_PRESS = 0.06

export type Run = {
  course: Course
  time: number
  /** How far the ball's centre has rolled. */
  x: number
  /** The height of the ball's lowest point above the table. */
  y: number
  speedY: number
  onTable: boolean
  holding: boolean
  pressedAt: number
  leftTableAt: number
  stickyUntil: number
  /** What ended the run. The ball keeps moving for a while after it, for show. */
  crash: { how: 'hit' | 'fell'; time: number } | null
  /** How far the ball has bounced back after hitting something. */
  bounce: number
}

export const newRun = (seed: number): Run => ({
  course: createCourse(seed),
  time: 0,
  x: 0,
  y: 0,
  speedY: 0,
  onTable: true,
  holding: false,
  pressedAt: -1,
  leftTableAt: -1,
  stickyUntil: -1,
  crash: null,
  bounce: 0,
})

export const metres = (run: Run) => Math.floor(run.x)

export const isSticky = (run: Run) => run.time < run.stickyUntil

export function press(run: Run) {
  run.holding = true
  run.pressedAt = run.time
}

export function release(run: Run) {
  run.holding = false
}

const isOver = (obstacle: Obstacle, x: number) => x > obstacle.x && x < obstacle.x + obstacle.width

/** Whether the ball touches a box standing on the table. */
function touches(run: Run, left: number, width: number, height: number) {
  const centreY = run.y + BALL_RADIUS
  const nearestX = Math.min(Math.max(run.x, left + HIT_INSET), left + width - HIT_INSET)
  const nearestY = Math.min(centreY, height - HIT_INSET)
  return (run.x - nearestX) ** 2 + (centreY - nearestY) ** 2 < HIT_RADIUS ** 2
}

function hits(run: Run, obstacle: Obstacle) {
  if (obstacle.kind === 'cups') return touches(run, obstacle.x, obstacle.width, CUP_HEIGHT)
  if (obstacle.kind === 'die') return touches(run, dieX(obstacle, run.x), DIE_SIZE, DIE_SIZE)
  return false
}

/** Moves the run one `STEP` ahead. */
export function step(run: Run) {
  run.time += STEP

  if (run.crash) {
    run.speedY -= GRAVITY * STEP
    run.y += run.speedY * STEP
    if (run.crash.how === 'hit') {
      run.bounce += 3 * STEP
      if (run.y < 0) {
        run.y = 0
        run.speedY *= -0.5
      }
    }
    return
  }

  run.x += speedAt(run.x) * STEP
  run.course.extendTo(run.x + 40)
  const near = run.course.obstacles.filter((o) => o.x < run.x + 3 && o.x + o.width > run.x - 3)
  const overGap = near.some((o) => o.kind === 'gap' && isOver(o, run.x))

  if (run.onTable) {
    if (near.some((o) => o.kind === 'puddle' && isOver(o, run.x))) run.stickyUntil = run.time + STICKY_SECONDS
    if (overGap) {
      run.onTable = false
      run.leftTableAt = run.time
    }
  }

  const justLeft = !run.onTable && run.time - run.leftTableAt < LATE_PRESS
  if ((run.onTable || justLeft) && run.pressedAt >= 0 && run.time - run.pressedAt < EARLY_PRESS) {
    run.speedY = JUMP_SPEED * (isSticky(run) ? STICKY_JUMP : 1)
    run.y = Math.max(run.y, 0)
    run.onTable = false
    run.pressedAt = -1
    run.leftTableAt = -1
  }

  if (!run.onTable) {
    run.speedY -= (run.holding && run.speedY > 0 ? HELD_GRAVITY : GRAVITY) * STEP
    run.y += run.speedY * STEP
    if (run.y <= 0 && run.speedY <= 0) {
      if (!overGap && run.y > -0.25) {
        run.y = 0
        run.speedY = 0
        run.onTable = true
        run.leftTableAt = -1
      } else if (run.y < -0.25) {
        run.crash = { how: 'fell', time: run.time }
        return
      }
    }
  }

  if (near.some((o) => hits(run, o))) {
    run.crash = { how: 'hit', time: run.time }
    run.speedY = 6
  }
}

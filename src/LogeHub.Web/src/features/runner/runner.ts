import { STEP } from '../highscores/step'
import {
  BALL_RADIUS,
  CRATE_HEIGHT,
  CUP_HEIGHT,
  DIE_SIZE,
  LAMP_BOTTOM,
  bounceY,
  createCourse,
  oncomingX,
  speedAt,
  type Course,
  type Obstacle,
} from './course'

/**
 * The ball's movement and collisions, without drawing. Moves in fixed steps, so the game is the same on every screen.
 * Distances are in metres and times in seconds. See docs/features/side-runner.md.
 */

/** Slightly smaller than it looks, so a near miss is a miss. */
const HIT_RADIUS = 0.32
/** Cups are narrower at the bottom, and dice have round corners. */
const HIT_INSET = 0.1

/** Heavy enough to feel like a real ball: the longest jump is 2.4 m high and lasts two thirds of a second. */
const JUMP_SPEED = 14.2
const GRAVITY = 42
/** Letting go early stops the rise sooner, for a shorter jump. */
const LET_GO_GRAVITY = 70
const STICKY_JUMP = 0.8
const STICKY_SECONDS = 1
/** A press just before landing still jumps when the ball lands. */
const EARLY_PRESS = 0.12
/** The ball still gets up on a crate when it is this close to the top. */
const LEDGE = 0.25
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
  /** On a table or on a crate. */
  onGround: boolean
  landedAt: number
  /** How fast the ball fell when it landed, for the small bounce that `hop` shows. */
  landingSpeed: number
  holding: boolean
  pressedAt: number
  leftGroundAt: number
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
  onGround: true,
  landedAt: -1,
  landingSpeed: 0,
  holding: false,
  pressedAt: -1,
  leftGroundAt: -1,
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

/**
 * How high a real ball would bounce after landing. Only for show: the ball is on the ground and can jump at once.
 */
export function hop(run: Run) {
  const time = run.time - run.landedAt
  const speed = run.landingSpeed * 0.17
  return run.onGround && run.landedAt >= 0 ? Math.max(0, speed * time - (GRAVITY / 2) * time ** 2) : 0
}

/** Whether the ball touches a box between two heights above the table. */
function touches(run: Run, left: number, width: number, bottom: number, top: number) {
  const centreY = run.y + BALL_RADIUS
  const nearestX = Math.min(Math.max(run.x, left + HIT_INSET), left + width - HIT_INSET)
  const nearestY = Math.min(Math.max(centreY, bottom), top)
  return (run.x - nearestX) ** 2 + (centreY - nearestY) ** 2 < HIT_RADIUS ** 2
}

function hits(run: Run, obstacle: Obstacle) {
  switch (obstacle.kind) {
    case 'cups':
      return touches(run, obstacle.x, obstacle.width, 0, CUP_HEIGHT - HIT_INSET)
    case 'crates':
      // Only the front. The ball is on top of the rest, or has rolled off the back.
      return run.y < CRATE_HEIGHT - LEDGE && run.x < obstacle.x + 0.3 && run.x + HIT_RADIUS > obstacle.x
    case 'lamps':
      // The lamps hang from the ceiling, so there is no way over them.
      return touches(run, obstacle.x, obstacle.width, LAMP_BOTTOM + HIT_INSET, Infinity)
    case 'die':
      return touches(run, oncomingX(obstacle, run.x), DIE_SIZE, 0, DIE_SIZE - HIT_INSET)
    case 'bouncer': {
      const apartX = oncomingX(obstacle, run.x) + BALL_RADIUS - run.x
      return apartX ** 2 + (bounceY(obstacle, run.x) - run.y) ** 2 < (2 * HIT_RADIUS) ** 2
    }
    default:
      return false
  }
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
  const ground = near.some((o) => o.kind === 'crates' && isOver(o, run.x)) ? CRATE_HEIGHT : 0

  if (run.onGround) {
    if (near.some((o) => o.kind === 'puddle' && isOver(o, run.x))) run.stickyUntil = run.time + STICKY_SECONDS
    if (overGap || run.y > ground) {
      run.onGround = false
      run.leftGroundAt = run.time
    }
  }

  const justLeft = !run.onGround && run.time - run.leftGroundAt < LATE_PRESS
  if ((run.onGround || justLeft) && run.pressedAt >= 0 && run.time - run.pressedAt < EARLY_PRESS) {
    run.speedY = JUMP_SPEED * (isSticky(run) ? STICKY_JUMP : 1)
    run.y = Math.max(run.y, ground)
    run.onGround = false
    run.pressedAt = -1
    run.leftGroundAt = -1
  }

  if (!run.onGround) {
    run.speedY -= (run.speedY > 0 && !run.holding ? LET_GO_GRAVITY : GRAVITY) * STEP
    run.y += run.speedY * STEP
    if (run.speedY <= 0 && run.y <= ground && run.y > ground - LEDGE && !overGap) {
      run.landedAt = run.time
      run.landingSpeed = -run.speedY
      run.y = ground
      run.speedY = 0
      run.onGround = true
      run.leftGroundAt = -1
    } else if (run.y < -LEDGE) {
      run.crash = { how: 'fell', time: run.time }
      return
    }
  }

  if (near.some((o) => hits(run, o))) {
    run.crash = { how: 'hit', time: run.time }
    run.speedY = 6
  }
}

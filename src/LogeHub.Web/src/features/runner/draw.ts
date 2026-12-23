import {
  BALL_RADIUS,
  bounceY,
  CRATE_HEIGHT,
  CRATE_WIDTH,
  CUP_HEIGHT,
  CUP_WIDTH,
  DIE_SIZE,
  LAMP_BOTTOM,
  LAMP_WIDTH,
  oncomingX,
  type Obstacle,
} from './course'
import { hop, isSticky, type Run } from './runner'

/** The drawing always shows this many metres across, so everyone sees equally far ahead on any screen. */
const VIEW_WIDTH = 14
/** Where the ball is, from the left side. */
const BALL_AT = 2.6
/** From the bottom of the drawing up to the table top. */
const TABLE_AT = 2.3

const TABLE_THICKNESS = 0.55
const LEG_EVERY = 6
/** The string of lights, from the top: below the distance and the record. */
const LIGHTS_AT = 1.5

const FLAG_LOWEST = 3
const FLAG_LEVEL = 0.62
const FLAG_LEVELS = 6
const FLAG_FONT = 0.42

export type Flag = { x: number; name: string; own: boolean }

type Palette = Record<
  'wood' | 'woodLight' | 'green' | 'cupRed' | 'cupRedDark' | 'paint' | 'cream' | 'floor' | 'card' | 'upcoming' | 'event' | 'white',
  string
>

/** The colours from index.css. */
export function readPalette(element: Element): Palette {
  const style = getComputedStyle(element)
  const color = (name: string) => style.getPropertyValue(name).trim()
  return {
    wood: color('--wood'),
    woodLight: color('--wood-light'),
    green: color('--green'),
    cupRed: color('--cup-red'),
    cupRedDark: color('--cup-red-dark'),
    paint: color('--paint'),
    cream: color('--cream'),
    floor: color('--floor'),
    card: color('--card'),
    upcoming: color('--upcoming'),
    event: color('--event'),
    white: color('--on-color'),
  }
}

type Scene = {
  run: Run
  /** The time since the last step, so movement is smooth on screens that do not match the steps. */
  ahead: number
  speed: number
  flags: Flag[]
  palette: Palette
  /** False when the device asks for reduced motion: the background then stands still. */
  movingBackground: boolean
}

/** Draws one frame. The canvas is `width` by `height` CSS pixels. */
export function draw(ctx: CanvasRenderingContext2D, width: number, height: number, scene: Scene) {
  const { run, palette } = scene
  const scale = width / VIEW_WIDTH
  const viewHeight = height / scale
  const ballX = run.crash ? run.x : run.x + scene.speed * scene.ahead
  const left = ballX - BALL_AT
  const right = left + VIEW_WIDTH

  ctx.save()
  ctx.scale(scale, scale)
  drawRoom(ctx, viewHeight, scene.movingBackground ? left : 0, palette)

  // From here, x is metres along the course, and y is metres above the table, downwards negative.
  ctx.translate(-left, viewHeight - TABLE_AT)
  const seen = run.course.obstacles.filter((o) => o.x < right + 6 && o.x + o.width > left - 6)

  drawFlags(ctx, scene.flags, left, right, palette)
  drawTables(ctx, seen, left, right, palette)
  for (const obstacle of seen) {
    if (obstacle.kind === 'puddle') drawPuddle(ctx, obstacle)
    if (obstacle.kind === 'cups') for (let i = 0; i < obstacle.count; i++) drawCup(ctx, obstacle.x + i * CUP_WIDTH, palette)
    if (obstacle.kind === 'crates') for (let i = 0; i < obstacle.count; i++) drawCrate(ctx, obstacle.x + i * CRATE_WIDTH, palette)
    if (obstacle.kind === 'lamps') for (let i = 0; i < obstacle.count; i++) drawLamp(ctx, obstacle.x + i * LAMP_WIDTH, viewHeight, palette)
    if (obstacle.kind === 'die') drawDie(ctx, obstacle, ballX, palette)
    if (obstacle.kind === 'bouncer') {
      const x = oncomingX(obstacle, ballX) + BALL_RADIUS
      drawBall(ctx, x, bounceY(obstacle, ballX), palette.event, false)
    }
  }
  const y = run.onGround ? run.y + hop(run) : run.y + run.speedY * scene.ahead
  drawBall(ctx, ballX - run.bounce, y, '#ededed', isSticky(run))
  ctx.restore()
}

/** A dark street outside with lit windows, and a string of lights. Slower than the tables, so it looks far away. */
function drawRoom(ctx: CanvasRenderingContext2D, viewHeight: number, left: number, palette: Palette) {
  ctx.fillStyle = palette.floor
  ctx.fillRect(0, 0, VIEW_WIDTH, viewHeight)

  /** The street, hidden behind the tables. */
  const ground = viewHeight - TABLE_AT + 1.2
  const houses = left * 0.25
  const houseWidth = 3.2
  for (let i = Math.floor(houses / houseWidth); i * houseWidth < houses + VIEW_WIDTH; i++) {
    const x = i * houseWidth - houses
    const tall = 3 + variation(i) * 2.2
    ctx.fillStyle = palette.card
    ctx.beginPath()
    ctx.moveTo(x, viewHeight)
    ctx.lineTo(x, ground - tall)
    ctx.lineTo(x + houseWidth / 2, ground - tall - 1.1)
    ctx.lineTo(x + houseWidth - 0.15, ground - tall)
    ctx.lineTo(x + houseWidth - 0.15, viewHeight)
    ctx.fill()
    for (let w = 0; w < 4; w++) {
      const lit = variation(i * 7 + w) > 0.55
      ctx.fillStyle = lit ? palette.woodLight : palette.floor
      ctx.globalAlpha = lit ? 0.45 : 0.6
      ctx.fillRect(x + 0.6 + (w % 2) * 1.2, ground - tall + 0.4 + Math.floor(w / 2) * 1.2, 0.6, 0.7)
      ctx.globalAlpha = 1
    }
  }

  const lights = left * 0.5
  const span = 5
  for (let i = Math.floor(lights / span); i * span < lights + VIEW_WIDTH; i++) {
    const x = i * span - lights
    ctx.strokeStyle = palette.paint
    ctx.lineWidth = 0.05
    ctx.beginPath()
    ctx.moveTo(x, LIGHTS_AT)
    ctx.quadraticCurveTo(x + span / 2, LIGHTS_AT + 1.2, x + span, LIGHTS_AT)
    ctx.stroke()
    for (let b = 1; b < 6; b++) {
      const t = b / 6
      const y = LIGHTS_AT + 2 * t * (1 - t) * 1.2 + 0.1
      ctx.fillStyle = palette.woodLight
      ctx.globalAlpha = 0.15
      circle(ctx, x + t * span, y, 0.26)
      ctx.globalAlpha = 0.9
      circle(ctx, x + t * span, y, 0.09)
      ctx.globalAlpha = 1
    }
  }
}

/** The same number between 0 and 1 for the same `n`, so the houses keep their looks. */
function variation(n: number) {
  const value = Math.sin(n * 127.1) * 43758.5453
  return value - Math.floor(value)
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fill()
}

function drawTables(ctx: CanvasRenderingContext2D, seen: Obstacle[], left: number, right: number, palette: Palette) {
  let from = left - 1
  for (const gap of seen.filter((o) => o.kind === 'gap')) {
    drawTable(ctx, from, gap.x, left, right, palette)
    from = gap.x + gap.width
  }
  drawTable(ctx, from, right + 1, left, right, palette)
}

/** The lodge's table from the side: oak on top, the green edge and the black band. */
function drawTable(ctx: CanvasRenderingContext2D, from: number, to: number, left: number, right: number, palette: Palette) {
  if (to <= from || from > right || to < left) return
  ctx.fillStyle = palette.paint
  const legs = [from + 0.5, to - 0.8]
  for (let x = Math.ceil(from / LEG_EVERY) * LEG_EVERY; x < to; x += LEG_EVERY) if (x > from + 2 && x < to - 2) legs.push(x)
  for (const x of legs) ctx.fillRect(x, TABLE_THICKNESS, 0.3, TABLE_AT)

  ctx.fillStyle = palette.green
  ctx.beginPath()
  ctx.roundRect(from, 0, to - from, TABLE_THICKNESS, 0.12)
  ctx.fill()
  ctx.fillStyle = palette.paint
  ctx.fillRect(from, 0.17, to - from, 0.08)
  ctx.fillStyle = palette.wood
  ctx.beginPath()
  ctx.roundRect(from, 0, to - from, 0.18, [0.09, 0.09, 0, 0])
  ctx.fill()

  // Marks in the wood, which also show the speed.
  ctx.fillStyle = palette.woodLight
  ctx.globalAlpha = 0.6
  for (let i = Math.ceil(Math.max(from, left - 1) / 1.7); i * 1.7 < Math.min(to, right) - 0.8; i++) {
    ctx.fillRect(i * 1.7, 0.05 + variation(i) * 0.06, 0.3 + variation(i + 0.5) * 0.4, 0.03)
  }
  ctx.globalAlpha = 1
}

function drawPuddle(ctx: CanvasRenderingContext2D, puddle: Obstacle) {
  const middle = puddle.x + puddle.width / 2
  ctx.fillStyle = '#e8a52c'
  ctx.beginPath()
  ctx.ellipse(middle, 0.03, puddle.width / 2, 0.13, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#fff6dc'
  for (const [x, size] of [[-0.8, 0.08], [-0.55, 0.12], [-0.2, 0.07], [0.35, 0.1], [0.7, 0.07]]) circle(ctx, middle + x, -0.05, size)
}

function drawCup(ctx: CanvasRenderingContext2D, x: number, palette: Palette) {
  const bottom = 0.12
  ctx.fillStyle = palette.cupRed
  ctx.beginPath()
  ctx.moveTo(x + 0.03, -CUP_HEIGHT)
  ctx.lineTo(x + CUP_WIDTH - 0.03, -CUP_HEIGHT)
  ctx.lineTo(x + CUP_WIDTH - bottom, 0)
  ctx.lineTo(x + bottom, 0)
  ctx.fill()
  ctx.strokeStyle = palette.cupRedDark
  ctx.lineWidth = 0.04
  for (const y of [0.35, 0.7]) {
    ctx.beginPath()
    ctx.moveTo(x + 0.1, -y)
    ctx.lineTo(x + CUP_WIDTH - 0.1, -y)
    ctx.stroke()
  }
  ctx.fillStyle = palette.white
  ctx.beginPath()
  ctx.roundRect(x, -CUP_HEIGHT - 0.03, CUP_WIDTH, 0.13, 0.06)
  ctx.fill()
}

/** A crate of beer: slats, with the bottles' necks between them. */
function drawCrate(ctx: CanvasRenderingContext2D, x: number, palette: Palette) {
  const left = x + 0.03
  const width = CRATE_WIDTH - 0.06
  ctx.fillStyle = palette.paint
  ctx.fillRect(left, -CRATE_HEIGHT, width, CRATE_HEIGHT)
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = palette.green
    ctx.fillRect(left + 0.2 + i * 0.34, -0.85, 0.14, 0.7)
  }
  ctx.fillStyle = palette.woodLight
  for (const y of [-CRATE_HEIGHT, -0.62, -0.26]) ctx.fillRect(left, y, width, 0.24)
  ctx.fillRect(left, -CRATE_HEIGHT, 0.12, CRATE_HEIGHT)
  ctx.fillRect(left + width - 0.12, -CRATE_HEIGHT, 0.12, CRATE_HEIGHT)
}

/** A low lamp on a cord from the ceiling, with its light on the table. */
function drawLamp(ctx: CanvasRenderingContext2D, x: number, viewHeight: number, palette: Palette) {
  const middle = x + LAMP_WIDTH / 2
  const bottom = -LAMP_BOTTOM
  ctx.fillStyle = palette.woodLight
  ctx.globalAlpha = 0.18
  ctx.beginPath()
  ctx.moveTo(x + 0.1, bottom)
  ctx.lineTo(x + LAMP_WIDTH - 0.1, bottom)
  ctx.lineTo(x + LAMP_WIDTH + 0.15, 0)
  ctx.lineTo(x - 0.15, 0)
  ctx.fill()
  ctx.globalAlpha = 1
  circle(ctx, middle, bottom - 0.05, 0.16)

  ctx.fillStyle = palette.cream
  ctx.fillRect(middle - 0.03, -viewHeight, 0.06, viewHeight - LAMP_BOTTOM - 0.6)
  ctx.fillStyle = palette.cupRed
  ctx.beginPath()
  ctx.moveTo(middle - 0.15, bottom - 0.75)
  ctx.lineTo(middle + 0.15, bottom - 0.75)
  ctx.lineTo(x + LAMP_WIDTH - 0.04, bottom - 0.05)
  ctx.lineTo(x + 0.04, bottom - 0.05)
  ctx.fill()
}

/** Where the pips are for each face, in quarters of the die from its middle. */
const PIPS = [
  [[0, 0]],
  [[-1, -1], [1, 1]],
  [[-1, -1], [0, 0], [1, 1]],
  [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
]

function drawDie(ctx: CanvasRenderingContext2D, die: Obstacle, ballX: number, palette: Palette) {
  const x = oncomingX(die, ballX)
  // It tips over one corner at a time, a quarter turn for each side it rolls.
  const turns = -x / DIE_SIZE
  const angle = (turns - Math.floor(turns)) * (Math.PI / 2)
  const half = DIE_SIZE / 2
  const lift = half * (Math.cos(angle) + Math.sin(angle))
  ctx.save()
  ctx.translate(x + half, -lift)
  ctx.rotate(-angle)
  ctx.fillStyle = palette.white
  ctx.beginPath()
  ctx.roundRect(-half, -half, DIE_SIZE, DIE_SIZE, 0.14)
  ctx.fill()
  ctx.fillStyle = palette.paint
  for (const [px, py] of PIPS[Math.floor(variation(die.x) * 6)]) circle(ctx, px * 0.24, py * 0.24, 0.085)
  ctx.restore()
}

function drawFlags(ctx: CanvasRenderingContext2D, flags: Flag[], left: number, right: number, palette: Palette) {
  ctx.font = `600 ${FLAG_FONT}px Jost, system-ui, sans-serif`
  ctx.textBaseline = 'middle'
  // Each flag takes the lowest height where it does not cover the ones before it.
  const taken: number[] = []
  for (const { x, name, own } of [...flags].sort((a, b) => a.x - b.x)) {
    const width = ctx.measureText(name).width + 0.4
    let level = 0
    while (level < FLAG_LEVELS - 1 && (taken[level] ?? -Infinity) > x) level++
    taken[level] = x + width + 0.1
    if (x > right || x + width < left) continue

    const y = -(FLAG_LOWEST + level * FLAG_LEVEL)
    ctx.fillStyle = own ? palette.upcoming : palette.cream
    ctx.fillRect(x - 0.04, y - 0.05, 0.08, -y + 0.05)
    ctx.fillRect(x, y - 0.05, width, FLAG_LEVEL - 0.06)
    ctx.fillStyle = palette.paint
    ctx.fillText(name, x + 0.2, y + 0.24)
  }
}

function drawBall(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, sticky: boolean) {
  const centreY = -y - BALL_RADIUS
  ctx.fillStyle = color
  circle(ctx, x, centreY, BALL_RADIUS)
  const shine = ctx.createRadialGradient(x - 0.12, centreY - 0.16, 0, x, centreY, BALL_RADIUS)
  shine.addColorStop(0, '#fff')
  shine.addColorStop(0.55, 'rgb(255 255 255 / 0)')
  shine.addColorStop(1, 'rgb(0 0 0 / 0.22)')
  ctx.fillStyle = shine
  circle(ctx, x, centreY, BALL_RADIUS)

  // The seam turns with the ball, so it is seen to roll.
  ctx.save()
  ctx.translate(x, centreY)
  ctx.rotate(x / BALL_RADIUS)
  ctx.strokeStyle = 'rgb(0 0 0 / 0.3)'
  ctx.lineWidth = 0.035
  ctx.beginPath()
  ctx.ellipse(0, 0, BALL_RADIUS * 0.96, BALL_RADIUS * 0.3, 0, 0, Math.PI)
  ctx.stroke()
  if (sticky) {
    ctx.fillStyle = '#e8a52c'
    for (const angle of [0.4, 1.9, 3.3, 4.9]) circle(ctx, Math.cos(angle) * 0.34, Math.sin(angle) * 0.34, 0.09)
  }
  ctx.restore()
}

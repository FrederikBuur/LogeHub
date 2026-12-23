import { circle } from '../highscores/circle'
import { drawFlags } from '../highscores/flags'
import type { Scene } from '../highscores/HighscoreGamePage'
import type { Palette } from '../highscores/palette'
import { variation } from '../highscores/random'
import { flyingAt, openingAt, seaAt, type Anchor, type Cooler } from './course'
import { FIRE_SECONDS, ICE_SLOPE, type Run } from './hook'

/** The drawing always shows this many metres across, so everyone sees equally far ahead on any screen. */
const VIEW_WIDTH = 22
/** Where the passenger is, from the left side. */
const PASSENGER_AT = 6
/** From the bottom of the drawing up to where the sea is at the start. */
const SEA_AT = 0.9
/** The drawing follows the passenger up when there is less room than this above. */
const ROOM_ABOVE = 3.5
/** The flags are made for a drawing of 14 metres across. */
const FLAG_SCALE = VIEW_WIDTH / 14

/** How long the hook is seen flying to the anchor. */
const HOOK_SECONDS = 0.07
/** From this much heat, the edges glow. */
const HOT = 0.6
/** How long the relief is seen after milk or creme fraiche. */
const RELIEF_SECONDS = 0.6

/** Colours of real things, which are not in the palette. */
const SKIN = [233, 185, 143]
const HOT_SKIN = [214, 48, 34]
const SEA = '#12333a'
const SEA_LIGHT = '#2f6a70'
const ICE = '#d9eef2'
const ICE_SHADE = '#9cc6d1'
const GOLD = '#d8a53a'
const FUNNEL = '#c98a3c'
/** Darker, for what stands behind the passenger. */
const TEMPLE = '#6e5a2c'
const FUNNEL_DARK = '#7a5730'
const MILK_BLUE = '#2f6fb5'

type Ctx = CanvasRenderingContext2D
type Point = [number, number]

function line(ctx: Ctx, ...points: Point[]) {
  ctx.beginPath()
  for (const [x, y] of points) ctx.lineTo(x, y)
  ctx.stroke()
}

function shape(ctx: Ctx, ...points: Point[]) {
  ctx.beginPath()
  for (const [x, y] of points) ctx.lineTo(x, y)
  ctx.fill()
}

/** Draws one frame. The canvas is `width` by `height` CSS pixels. */
export function draw(ctx: Ctx, width: number, height: number, scene: Scene<Run>) {
  const { run, palette, movingBackground } = scene
  const scale = width / VIEW_WIDTH
  const viewHeight = height / scale
  const ahead = run.crash ? 0 : scene.ahead
  const x = run.x + run.speedX * ahead
  const y = run.y + run.speedY * ahead
  const left = x - PASSENGER_AT
  const right = left + VIEW_WIDTH
  const up = Math.max(0, y + SEA_AT + ROOM_ABOVE - viewHeight)
  const sea = seaAt(run.x)
  const time = movingBackground ? run.time : 0

  ctx.save()
  ctx.scale(scale, scale)
  drawBackground(ctx, viewHeight, movingBackground ? left : 0, time, palette)

  // From here, x is metres along the course, and y is metres above the sea at the start, downwards negative.
  ctx.translate(-left, viewHeight - SEA_AT + up)
  const top = -(viewHeight - SEA_AT + up)
  const anchors = run.course.anchors.filter((a) => a.x > left - 6 && a.x < right + 6)
  for (const anchor of anchors) drawSupport(ctx, anchor, palette)

  ctx.save()
  ctx.scale(FLAG_SCALE, FLAG_SCALE)
  const flags = scene.flags.map((flag) => ({ ...flag, x: flag.x / FLAG_SCALE }))
  drawFlags(ctx, flags, left / FLAG_SCALE, right / FLAG_SCALE, palette)
  ctx.restore()

  for (const anchor of anchors) drawAnchor(ctx, anchor, anchor === run.marked, x, y, palette)
  for (const cooler of run.course.coolers) {
    if (cooler.x > left - 2 && cooler.x < right + 2 && !run.taken.has(cooler)) drawCooler(ctx, cooler, time, palette)
  }
  for (const obstacle of run.course.obstacles) {
    if (obstacle.x < left - 4 || obstacle.x > right + 4) continue
    if (obstacle.kind === 'iceberg') drawIceberg(ctx, obstacle.x, obstacle.y)
    else if (obstacle.kind === 'chilies') drawChilies(ctx, obstacle.x, obstacle.y, top, palette)
    else if (obstacle.kind === 'gate') {
      const { low, high } = openingAt(obstacle, run.time)
      drawIceberg(ctx, obstacle.x, low)
      drawChilies(ctx, obstacle.x, high, top, palette)
    } else {
      const at = flyingAt(obstacle, run.time)
      if (obstacle.kind === 'noodles') drawNoodles(ctx, at.x, at.y, palette)
      else drawSeagull(ctx, at.x, at.y, run.time, palette)
    }
  }
  if (run.rope) drawRope(ctx, run, x, y, palette)
  drawPassenger(ctx, run, x, y, palette)
  drawSea(ctx, left, right, sea, time)
  ctx.restore()

  drawHeat(ctx, width, height, run.heat, palette)
}

/** The night over the bay: the moon, sky lanterns, steep islands, and the sinking ship. Slower than the course, so it looks far away. */
function drawBackground(ctx: Ctx, viewHeight: number, left: number, time: number, palette: Palette) {
  ctx.fillStyle = palette.floor
  ctx.fillRect(0, 0, VIEW_WIDTH, viewHeight)
  ctx.fillStyle = palette.cream
  for (let i = 0; i < 30; i++) {
    ctx.globalAlpha = 0.15 + variation(i + 0.3) * 0.35
    circle(ctx, variation(i) * VIEW_WIDTH, variation(i + 0.7) * viewHeight * 0.7, 0.04)
  }
  ctx.globalAlpha = 0.08
  circle(ctx, 17.5, 4.2, 1.8)
  ctx.globalAlpha = 0.85
  circle(ctx, 17.5, 4.2, 1.2)

  const horizon = viewHeight - 3.6

  // Limestone islands: steep sides and round, green tops.
  for (const { pace, width, tall, alpha } of [
    { pace: 0.06, width: 5.5, tall: 3, alpha: 0.6 },
    { pace: 0.14, width: 8, tall: 4.5, alpha: 1 },
  ]) {
    const moved = left * pace
    ctx.fillStyle = palette.card
    ctx.globalAlpha = alpha
    for (let i = Math.floor(moved / width) - 1; i * width < moved + VIEW_WIDTH; i++) {
      const x = i * width - moved + variation(i + pace) * 2
      const half = 1 + variation(i * 3 + pace) * 1.2
      const roof = horizon - 1.6 - variation(i * 5 + pace) * tall
      ctx.beginPath()
      ctx.moveTo(x - half - 0.4, horizon + 0.1)
      ctx.bezierCurveTo(x - half, roof, x - half * 0.7, roof, x, roof)
      ctx.bezierCurveTo(x + half * 0.8, roof, x + half * 0.9, roof + 1, x + half + 0.3, horizon + 0.1)
      ctx.fill()
    }
  }

  ctx.globalAlpha = 1
  drawShip(ctx, 15 - ((left * 0.1 + 6) % 44) + (left * 0.1 + 6 < 0 ? -44 : 0), horizon, palette)

  // Paper lanterns rising over the bay.
  for (let i = 0; i < 11; i++) {
    const depth = 0.4 + variation(i + 0.2) * 0.6
    const span = VIEW_WIDTH + 2
    const x = (((variation(i + 0.6) * span - left * 0.15 * depth) % span) + span) % span - 1
    const rise = viewHeight * 0.8
    const y = rise - ((variation(i + 0.9) * rise + time * 0.25 * depth) % rise) + 0.5
    ctx.fillStyle = palette.event
    ctx.globalAlpha = 0.12
    circle(ctx, x, y, 0.7 * depth)
    ctx.globalAlpha = 0.75
    ctx.beginPath()
    ctx.roundRect(x - 0.2 * depth, y - 0.3 * depth, 0.4 * depth, 0.55 * depth, 0.12 * depth)
    ctx.fill()
  }

  ctx.globalAlpha = 1
  ctx.fillStyle = SEA
  ctx.fillRect(0, horizon, VIEW_WIDTH, viewHeight)
  // The moon in the water.
  ctx.fillStyle = palette.cream
  ctx.globalAlpha = 0.13
  for (let i = 0; i < 7; i++) {
    const half = 1.3 - i * 0.12 + variation(i) * 0.4
    ctx.fillRect(17.5 - half, horizon + 0.25 + i * 0.42, half * 2, 0.09)
  }
  ctx.globalAlpha = 1
}

/** The ship far out, going down by the bow with its lights on. It comes by again and again. */
function drawShip(ctx: Ctx, x: number, horizon: number, palette: Palette) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, VIEW_WIDTH, horizon + 0.02)
  ctx.clip()
  ctx.translate(x, horizon + 0.5)
  ctx.rotate(-0.3)
  ctx.fillStyle = palette.paint
  shape(ctx, [-4, -1.1], [4.6, -1.1], [4.2, 1.5], [-3.6, 1.5])
  ctx.fillStyle = palette.cream
  ctx.globalAlpha = 0.65
  ctx.fillRect(-2.6, -1.6, 5.8, 0.5)
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = FUNNEL
    ctx.fillRect(-2 + i * 1.35, -2.8, 0.5, 1.2)
    ctx.fillStyle = palette.paint
    ctx.fillRect(-2 + i * 1.35, -2.8, 0.5, 0.35)
  }
  ctx.fillStyle = palette.woodLight
  ctx.globalAlpha = 0.8
  for (let i = 0; i < 14; i++) ctx.fillRect(-3.2 + i * 0.52, -0.75, 0.14, 0.14)
  ctx.restore()
}

/** The sea in front, which the passenger can fall into. */
function drawSea(ctx: Ctx, left: number, right: number, sea: number, time: number) {
  const wave = (x: number) => -sea + 0.1 * Math.sin(x * 1.3 + time * 1.6) + 0.05 * Math.sin(x * 2.9 - time)
  ctx.beginPath()
  ctx.moveTo(left, 6)
  for (let x = left; x <= right + 0.4; x += 0.4) ctx.lineTo(x, wave(x))
  ctx.lineTo(right + 0.4, 6)
  ctx.fillStyle = SEA
  ctx.globalAlpha = 0.93
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.strokeStyle = SEA_LIGHT
  ctx.lineWidth = 0.1
  ctx.beginPath()
  for (let x = left; x <= right + 0.4; x += 0.4) ctx.lineTo(x, wave(x))
  ctx.stroke()
  ctx.fillStyle = SEA_LIGHT
  ctx.globalAlpha = 0.5
  for (let i = Math.floor(left / 1.9); i * 1.9 < right; i++) {
    ctx.fillRect(i * 1.9 + variation(i), -sea + 0.4 + variation(i + 0.5) * (sea + 0.3), 0.5 + variation(i + 0.2) * 0.6, 0.05)
  }
  ctx.globalAlpha = 1
}

/** What the anchor hangs on: parts of the ship, and of Thailand. It stands behind the passenger, and is safe to touch. */
function drawSupport(ctx: Ctx, { x, y, looks }: Anchor, palette: Palette) {
  ctx.save()
  ctx.translate(x, -y)
  ctx.globalAlpha = 0.6
  ctx.strokeStyle = palette.wood
  ctx.fillStyle = palette.wood
  ctx.lineWidth = 0.16
  if (looks === 'mast') {
    line(ctx, [1.4, y + 1], [1.4, -2])
    line(ctx, [0, 0], [0, -0.8], [2.8, -0.8])
    ctx.fillRect(0.95, 0.6, 0.9, 0.7)
    ctx.lineWidth = 0.05
    line(ctx, [1.4, -2], [3.6, y + 1])
    line(ctx, [1.4, -2], [-0.8, y + 1])
    // The flag of Thailand: red, white, blue in the middle.
    const stripe = 0.16
    for (const [i, color] of [palette.cupRed, palette.white, '#2d3a8c', '#2d3a8c', palette.white, palette.cupRed].entries()) {
      ctx.fillStyle = color
      ctx.fillRect(1.48, -2 + i * stripe, 1.4, stripe)
    }
  } else if (looks === 'funnel') {
    ctx.globalAlpha = 1
    ctx.fillStyle = FUNNEL_DARK
    shape(ctx, [0.5, -0.9], [2.7, -0.9], [2.4, y + 1], [0.2, y + 1])
    ctx.fillStyle = palette.paint
    shape(ctx, [0.55, -1.9], [2.75, -1.9], [2.7, -0.6], [0.5, -0.6])
    ctx.strokeStyle = palette.paint
    line(ctx, [0.6, -0.4], [0, -0.4], [0, 0])
  } else if (looks === 'temple') {
    // A golden spire on rings that get wider downwards, and the bell-shaped body.
    ctx.globalAlpha = 1
    ctx.fillStyle = TEMPLE
    shape(ctx, [1.5, -2.6], [1.65, 0], [1.35, 0])
    for (let i = 0; i < 5; i++) {
      ctx.beginPath()
      ctx.roundRect(1.5 - 0.25 - i * 0.12, i * 0.3, 0.5 + i * 0.24, 0.24, 0.1)
      ctx.fill()
    }
    ctx.beginPath()
    ctx.moveTo(0.9, 1.5)
    ctx.bezierCurveTo(0.5, 3, 0.2, 3.6, -0.1, 4)
    ctx.lineTo(3.1, 4)
    ctx.bezierCurveTo(2.8, 3.6, 2.5, 3, 2.1, 1.5)
    ctx.fill()
    ctx.fillRect(-0.3, 4.15, 3.6, 0.4)
    ctx.fillRect(-0.1, 4.7, 3.2, y)
    ctx.strokeStyle = TEMPLE
    line(ctx, [1.5, -0.5], [0, -0.5], [0, 0])
  } else {
    line(ctx, [1.5, y + 1], [1.5, -0.7], [0, -0.7], [0, 0])
    ctx.fillStyle = palette.cupRed
    for (const side of [0.85, 2.15]) {
      ctx.lineWidth = 0.05
      line(ctx, [1.5, -0.7], [side, -0.3])
      ctx.globalAlpha = 0.15
      circle(ctx, side, 0.2, 0.95)
      ctx.globalAlpha = 0.85
      ctx.beginPath()
      ctx.ellipse(side, 0.2, 0.42, 0.5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillRect(side - 0.03, 0.7, 0.06, 0.4)
    }
  }
  ctx.restore()
}

function drawAnchor(ctx: Ctx, anchor: Anchor, marked: boolean, fromX: number, fromY: number, palette: Palette) {
  if (marked) {
    ctx.strokeStyle = palette.upcoming
    ctx.lineWidth = 0.06
    ctx.setLineDash([0.25, 0.25])
    line(ctx, [fromX, -fromY], [anchor.x, -anchor.y])
    ctx.setLineDash([])
    ctx.lineWidth = 0.1
    ctx.beginPath()
    ctx.arc(anchor.x, -anchor.y, 0.62, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.strokeStyle = marked ? palette.upcoming : palette.woodLight
  ctx.lineWidth = 0.13
  ctx.beginPath()
  ctx.arc(anchor.x, -anchor.y, 0.27, 0, Math.PI * 2)
  ctx.stroke()
}

/** A cold glow around it tells it from everything that hurts. */
function drawCooler(ctx: Ctx, { x, y, looks }: Cooler, time: number, palette: Palette) {
  ctx.save()
  ctx.translate(x, -y + 0.12 * Math.sin(time * 2.5 + x))
  ctx.fillStyle = ICE
  ctx.globalAlpha = 0.14
  circle(ctx, 0, 0, 1.25)
  circle(ctx, 0, 0, 0.95)
  ctx.globalAlpha = 1
  if (looks === 'milk') {
    // A carton with a folded top.
    ctx.fillStyle = palette.white
    ctx.fillRect(-0.4, -0.35, 0.8, 1.1)
    shape(ctx, [-0.4, -0.35], [0.4, -0.35], [0.22, -0.72], [-0.22, -0.72])
    ctx.fillRect(-0.24, -0.9, 0.48, 0.2)
    ctx.fillStyle = MILK_BLUE
    ctx.fillRect(-0.4, -0.38, 0.8, 0.08)
    ctx.fillRect(-0.4, 0.45, 0.8, 0.3)
    label(ctx, 'MÆLK', 0.12, 0.23, MILK_BLUE)
  } else {
    // A tub with a lid, and a dollop that is almost an ice cream.
    ctx.fillStyle = palette.white
    circle(ctx, 0, -0.42, 0.26)
    circle(ctx, 0.05, -0.64, 0.15)
    ctx.fillStyle = palette.cream
    shape(ctx, [-0.62, -0.2], [0.62, -0.2], [0.48, 0.65], [-0.48, 0.65])
    ctx.fillStyle = palette.green
    ctx.beginPath()
    ctx.roundRect(-0.68, -0.34, 1.36, 0.2, 0.06)
    ctx.fill()
    label(ctx, 'CREME', 0.08, 0.27, palette.greenDark)
    label(ctx, 'FRAICHE', 0.37, 0.22, palette.greenDark)
  }
  ctx.restore()
}

function label(ctx: Ctx, text: string, y: number, size: number, color: string) {
  ctx.fillStyle = color
  ctx.font = `800 ${size}px Jost, system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 0, y)
}

function drawIceberg(ctx: Ctx, x: number, y: number) {
  const half = (h: number) => (y - h) / ICE_SLOPE
  const foot = -1
  ctx.save()
  ctx.translate(x, 0)
  ctx.fillStyle = ICE
  shape(ctx, [0, -y], [half(y * 0.75), -y * 0.75], [half(y * 0.5) * 0.85, -y * 0.5], [half(0), 0], [half(foot), 1], [-half(foot), 1], [-half(y * 0.35), -y * 0.35], [-half(y * 0.6) * 0.8, -y * 0.6])
  ctx.fillStyle = ICE_SHADE
  shape(ctx, [0, -y], [half(y * 0.75), -y * 0.75], [half(y * 0.5) * 0.85, -y * 0.5], [half(0), 0], [half(foot), 1], [0.2, 1], [0.35, -y * 0.3], [-0.1, -y * 0.55])
  ctx.restore()
}

/** Chilies on a string, like the garlands that hang to dry. */
function drawChilies(ctx: Ctx, x: number, y: number, top: number, palette: Palette) {
  ctx.strokeStyle = palette.woodLight
  ctx.lineWidth = 0.06
  line(ctx, [x, top - 1], [x, -y - 0.6])
  for (let i = 0; -y - i * 0.42 > top - 1; i++) {
    const side = i % 2 === 0 ? 1 : -1
    ctx.save()
    // The lowest one ends where the opening starts.
    ctx.translate(x, -y - 0.72 - i * 0.42)
    ctx.scale(side, 1)
    ctx.fillStyle = i % 3 === 0 ? palette.cupRedDark : palette.cupRed
    ctx.beginPath()
    ctx.moveTo(-0.08, 0)
    ctx.quadraticCurveTo(0.42, -0.02, 0.3, 0.72)
    ctx.quadraticCurveTo(0.08, 0.5, -0.08, 0)
    ctx.fill()
    ctx.fillStyle = palette.green
    circle(ctx, 0.04, -0.01, 0.1)
    ctx.restore()
  }
}

function drawNoodles(ctx: Ctx, x: number, y: number, palette: Palette) {
  ctx.save()
  ctx.translate(x, -y)
  ctx.strokeStyle = palette.cream
  ctx.globalAlpha = 0.4
  ctx.lineWidth = 0.07
  for (const steam of [-0.3, 0.05, 0.4]) {
    ctx.beginPath()
    ctx.moveTo(steam, -0.5)
    ctx.bezierCurveTo(steam + 0.25, -0.75, steam - 0.2, -0.95, steam + 0.05, -1.25)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  ctx.strokeStyle = palette.wood
  ctx.lineWidth = 0.08
  line(ctx, [0.1, -0.1], [0.85, -0.95])
  line(ctx, [0.25, -0.1], [1.02, -0.85])
  ctx.fillStyle = palette.woodLight
  for (const [px, size] of [[-0.42, 0.2], [-0.12, 0.27], [0.22, 0.25], [0.46, 0.18]]) circle(ctx, px, -0.15, size)
  ctx.strokeStyle = palette.wood
  ctx.lineWidth = 0.05
  for (const px of [-0.3, 0, 0.3]) {
    ctx.beginPath()
    ctx.arc(px, -0.15, 0.17, Math.PI, Math.PI * 2)
    ctx.stroke()
  }
  ctx.fillStyle = palette.cupRed
  ctx.beginPath()
  ctx.arc(0, -0.08, 0.7, 0, Math.PI)
  ctx.fill()
  ctx.fillStyle = GOLD
  ctx.fillRect(-0.7, -0.1, 1.4, 0.12)
  // Noodles over the edge.
  ctx.strokeStyle = palette.woodLight
  ctx.lineWidth = 0.09
  line(ctx, [-0.45, -0.1], [-0.5, 0.35])
  line(ctx, [-0.28, -0.1], [-0.3, 0.6])
  ctx.restore()
}

function drawSeagull(ctx: Ctx, x: number, y: number, time: number, palette: Palette) {
  const flap = Math.sin(time * 11) * 0.45
  ctx.save()
  ctx.translate(x, -y)
  ctx.scale(-1, 1)
  ctx.fillStyle = palette.white
  ctx.beginPath()
  ctx.ellipse(0, 0, 0.62, 0.28, -0.1, 0, Math.PI * 2)
  ctx.fill()
  circle(ctx, 0.52, -0.2, 0.23)
  shape(ctx, [-0.5, -0.1], [-0.95, -0.2], [-0.9, 0.15])
  ctx.fillStyle = palette.event
  shape(ctx, [0.7, -0.25], [1.02, -0.1], [0.68, -0.08])
  ctx.fillStyle = palette.paint
  circle(ctx, 0.58, -0.25, 0.05)
  // An angry eyebrow.
  ctx.strokeStyle = palette.paint
  ctx.lineWidth = 0.05
  line(ctx, [0.44, -0.38], [0.66, -0.31])
  ctx.fillStyle = '#b9c2c4'
  shape(ctx, [-0.25, -0.05], [0.25, -0.1], [-0.15, -0.75 - flap], [-0.55, -0.8 - flap])
  ctx.fillStyle = palette.paint
  shape(ctx, [-0.15, -0.75 - flap], [-0.55, -0.8 - flap], [-0.42, -0.55 - flap * 0.7])
  ctx.restore()
}

/** The rope runs out to the anchor just after the hook is fired. */
function drawRope(ctx: Ctx, run: Run, x: number, y: number, palette: Palette) {
  if (!run.rope) return
  const { anchor, since } = run.rope
  const out = since < 0 ? 1 : Math.min((run.time - since) / HOOK_SECONDS, 1)
  const endX = x + (anchor.x - x) * out
  const endY = y + (anchor.y - y) * out
  ctx.strokeStyle = palette.cream
  ctx.lineWidth = 0.08
  line(ctx, [x, -y], [endX, -endY])
  ctx.lineWidth = 0.11
  ctx.beginPath()
  ctx.arc(endX, -endY, 0.2, 0.2, Math.PI * 1.2)
  ctx.stroke()
}

/** The passenger: a life vest from the ship, elephant trousers from the market, and a head that shows the heat. */
function drawPassenger(ctx: Ctx, run: Run, x: number, y: number, palette: Palette) {
  ctx.save()
  ctx.translate(x, -y)
  const anchor = run.rope?.anchor
  const lean = anchor
    ? Math.atan2(anchor.x - x, anchor.y - y)
    : run.crash
      ? (run.time - run.crash.time) * 5
      : Math.max(-0.5, Math.min(run.speedX * 0.05, 1.1))
  ctx.rotate(lean)

  const heat = Math.min(run.heat, 1)
  const skinAt = (hot: number) => `rgb(${SKIN.map((part, i) => Math.round(part + (HOT_SKIN[i] - part) * hot)).join(' ')})`
  const body = skinAt(heat * 0.35)
  const head = skinAt(heat ** 1.5)

  const limbs = (outline: boolean) => {
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    const limb = (color: string, width: number, ...points: Point[]) => {
      ctx.strokeStyle = outline ? palette.paint : color
      ctx.lineWidth = width + (outline ? 0.14 : 0)
      line(ctx, ...points)
    }
    limb(body, 0.15, [-0.5, 0.98], [-0.62, 1.12])
    limb(body, 0.15, [0.08, 1.08], [0.06, 1.24])
    limb(palette.cupRedDark, 0.32, [-0.08, 0.35], [-0.28, 0.7], [-0.46, 0.92])
    limb(palette.cupRedDark, 0.32, [0.08, 0.35], [0.2, 0.7], [0.08, 1.02])
    if (anchor) limb(body, 0.17, [0.12, -0.2], [0.08, -0.95])
    else limb(body, 0.17, [0.12, -0.2], [0.6, -0.45])
    limb(body, 0.17, [-0.12, -0.2], [-0.5, 0.15])
    limb(palette.event, 0.5, [0, -0.1], [0, 0.26])
  }
  limbs(true)
  limbs(false)

  // The pattern on the trousers, and the straps of the vest.
  ctx.fillStyle = GOLD
  for (const [px, py] of [[-0.2, 0.58], [-0.36, 0.78], [0.16, 0.58], [0.14, 0.86]]) circle(ctx, px, py, 0.05)
  ctx.fillStyle = palette.white
  ctx.fillRect(-0.25, -0.02, 0.5, 0.09)
  ctx.fillRect(-0.25, 0.2, 0.5, 0.09)

  ctx.fillStyle = palette.paint
  circle(ctx, 0.04, -0.64, 0.37)
  ctx.fillStyle = head
  circle(ctx, 0.04, -0.64, 0.3)
  // Hair, an eye and an open mouth.
  ctx.fillStyle = '#4a2c17'
  ctx.beginPath()
  ctx.arc(0.02, -0.68, 0.31, Math.PI * 0.9, Math.PI * 1.85)
  ctx.fill()
  ctx.fillStyle = palette.white
  circle(ctx, 0.17, -0.67, 0.08)
  ctx.fillStyle = palette.paint
  circle(ctx, 0.2, -0.67, 0.04)
  ctx.beginPath()
  ctx.ellipse(0.2, -0.49, 0.06, 0.04 + heat * 0.06, 0, 0, Math.PI * 2)
  ctx.fill()

  // A breath of fire grows and dies out again, and is bigger the hotter it gets.
  const breath = (run.time - run.fireAt) / FIRE_SECONDS
  if (breath > 0 && breath < 1 && !run.crash) {
    const size = (0.9 + heat) * Math.sin(breath * Math.PI)
    for (const [color, part] of [[palette.cupRed, 1], [palette.event, 0.7], [palette.warning, 0.4]] as const) {
      const reach = size * part
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.moveTo(0.27, -0.49)
      ctx.quadraticCurveTo(0.27 + reach * 0.6, -0.49 - reach * 0.4, 0.27 + reach, -0.52)
      ctx.quadraticCurveTo(0.27 + reach * 0.6, -0.49 + reach * 0.32, 0.27, -0.49)
      ctx.fill()
    }
  }
  ctx.lineCap = 'butt'
  ctx.lineJoin = 'miter'
  ctx.restore()

  // A cold ring spreads after milk or creme fraiche.
  const relief = (run.time - run.cooledAt) / RELIEF_SECONDS
  if (relief < 1) {
    ctx.strokeStyle = ICE
    ctx.globalAlpha = 1 - relief
    ctx.lineWidth = 0.14
    ctx.beginPath()
    ctx.arc(x, -y, 0.8 + relief * 1.5, 0, Math.PI * 2)
    ctx.stroke()
    ctx.globalAlpha = 1
  }
}

/** The heat as a bar below the distance, and a glow at the edges when it gets hot. It grows steadily, and never flashes. */
function drawHeat(ctx: Ctx, width: number, height: number, heat: number, palette: Palette) {
  const glow = Math.max(0, Math.min((heat - HOT) / (1 - HOT), 1))
  if (glow > 0) {
    ctx.fillStyle = palette.cupRed
    for (const [from, to] of [[0, width * 0.18], [width, width * 0.82]]) {
      const edge = ctx.createLinearGradient(from, 0, to, 0)
      edge.addColorStop(0, palette.cupRed)
      edge.addColorStop(1, 'transparent')
      ctx.globalAlpha = glow * 0.6
      ctx.fillStyle = edge
      ctx.fillRect(Math.min(from, to), 0, width * 0.18, height)
    }
    ctx.globalAlpha = 1
  }

  const x = 14
  const y = 52
  const length = Math.min(width * 0.36, 190)
  const thick = 9
  ctx.fillStyle = palette.paint
  ctx.beginPath()
  ctx.roundRect(x - 2, y - 2, length + 4, thick + 4, 7)
  ctx.fill()
  const colors = ctx.createLinearGradient(x, 0, x + length, 0)
  colors.addColorStop(0, ICE)
  colors.addColorStop(0.35, palette.event)
  colors.addColorStop(1, palette.cupRed)
  ctx.fillStyle = colors
  ctx.beginPath()
  ctx.roundRect(x, y, Math.max(length * Math.min(heat, 1), thick), thick, 5)
  ctx.fill()

  // A chili at the hot end.
  ctx.save()
  ctx.translate(x + length + 9, y - 3)
  ctx.scale(17, 17)
  ctx.rotate(0.5)
  ctx.fillStyle = palette.cupRed
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(0.75, 0, 0.45, 1.1)
  ctx.quadraticCurveTo(0.1, 0.75, 0, 0)
  ctx.fill()
  ctx.fillStyle = palette.upcoming
  circle(ctx, 0.2, 0, 0.17)
  ctx.restore()
}

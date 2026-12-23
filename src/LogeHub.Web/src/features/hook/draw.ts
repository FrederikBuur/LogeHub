import { circle } from '../highscores/circle'
import { drawFlags } from '../highscores/flags'
import type { Scene } from '../highscores/HighscoreGamePage'
import type { Palette } from '../highscores/palette'
import { variation } from '../highscores/random'
import { DRONE_CIRCLE, DRONE_SWING, droneAt, openingAt, type Anchor, type Obstacle } from './city'
import { AGENT_RADIUS, DRONE_RADIUS, type Run } from './hook'

/** The drawing always shows this many metres across, so everyone sees equally far ahead on any screen. */
const VIEW_WIDTH = 22
/** Where the agent is, from the left side. */
const AGENT_AT = 7
/** From the bottom of the drawing up to the street. */
const STREET_AT = 0.9
/** The drawing follows the agent up when there is less room than this above. */
const ROOM_ABOVE = 3.5
/** The flags are made for a drawing of 14 metres across. */
const FLAG_SCALE = VIEW_WIDTH / 14

/** How long the hook is seen flying to the anchor. */
const HOOK_SECONDS = 0.07
/** The edge glows when the helicopter is closer than this. */
const DANGER = 13

const SKIN = '#e9b98f'

type Ctx = CanvasRenderingContext2D

/** Draws one frame. The canvas is `width` by `height` CSS pixels. */
export function draw(ctx: Ctx, width: number, height: number, scene: Scene<Run>) {
  const { run, palette } = scene
  const scale = width / VIEW_WIDTH
  const viewHeight = height / scale
  const ahead = run.crash ? 0 : scene.ahead
  const x = run.x + run.speedX * ahead
  const y = run.y + run.speedY * ahead
  const left = x - AGENT_AT
  const right = left + VIEW_WIDTH
  const up = Math.max(0, y + STREET_AT + ROOM_ABOVE - viewHeight)

  ctx.save()
  ctx.scale(scale, scale)
  drawSky(ctx, viewHeight, scene.movingBackground ? left : 0, palette)

  // From here, x is metres through the city, and y is metres above the street, downwards negative.
  ctx.translate(-left, viewHeight - STREET_AT + up)
  const top = -(viewHeight - STREET_AT + up)
  const anchors = run.city.anchors.filter((a) => a.x > left - 6 && a.x < right + 6)
  for (const anchor of anchors) drawSupport(ctx, anchor, palette)
  drawStreet(ctx, left, right, palette)

  ctx.save()
  ctx.scale(FLAG_SCALE, FLAG_SCALE)
  const flags = scene.flags.map((flag) => ({ ...flag, x: flag.x / FLAG_SCALE }))
  drawFlags(ctx, flags, left / FLAG_SCALE, right / FLAG_SCALE, palette)
  ctx.restore()

  for (const anchor of anchors) drawAnchor(ctx, anchor, anchor === run.marked, x, y, palette)
  for (const obstacle of run.city.obstacles) {
    if (obstacle.x < left - 3 || obstacle.x > right + 3) continue
    if (obstacle.kind === 'drone') drawDrone(ctx, obstacle, run.time, palette)
    else if (obstacle.kind === 'laser-gate') {
      const { low, high } = openingAt(obstacle, run.time)
      drawLaser(ctx, obstacle.x, 0, -low, palette)
      drawLaser(ctx, obstacle.x, top - 1, -high, palette)
    } else drawLaser(ctx, obstacle.x, obstacle.kind === 'laser-above' ? top - 1 : 0, -obstacle.y, palette)
  }
  if (run.started) drawHelicopter(ctx, run, x, y, palette)
  if (run.rope) drawRope(ctx, run, x, y, palette)
  drawAgent(ctx, run, x, y, palette)
  ctx.restore()

  if (run.started) drawDanger(ctx, width, height, x - run.helicopterX, palette)
}

/** The moon, stars and two rows of houses, slower than the city, so they look far away. */
function drawSky(ctx: Ctx, viewHeight: number, left: number, palette: Palette) {
  ctx.fillStyle = palette.floor
  ctx.fillRect(0, 0, VIEW_WIDTH, viewHeight)
  ctx.fillStyle = palette.cream
  for (let i = 0; i < 30; i++) {
    ctx.globalAlpha = 0.15 + variation(i + 0.3) * 0.35
    circle(ctx, variation(i) * VIEW_WIDTH, variation(i + 0.7) * viewHeight * 0.7, 0.04)
  }
  ctx.globalAlpha = 0.08
  circle(ctx, 16.5, 4.4, 1.9)
  ctx.globalAlpha = 0.85
  circle(ctx, 16.5, 4.4, 1.3)
  ctx.globalAlpha = 0.12
  ctx.fillStyle = palette.paint
  for (const [x, y, size] of [[16.1, 4, 0.3], [16.9, 4.7, 0.4], [16.3, 5.1, 0.18]]) circle(ctx, x, y, size)
  ctx.globalAlpha = 1

  for (const { pace, width, low, tall, alpha } of [
    { pace: 0.12, width: 2.6, low: 5, tall: 4, alpha: 0.5 },
    { pace: 0.3, width: 3.6, low: 2.5, tall: 4, alpha: 1 },
  ]) {
    const moved = left * pace
    for (let i = Math.floor(moved / width); i * width < moved + VIEW_WIDTH; i++) {
      const x = i * width - moved
      const roof = viewHeight - low - variation(i + pace) * tall
      ctx.globalAlpha = alpha
      ctx.fillStyle = palette.card
      ctx.fillRect(x, roof, width - 0.15, viewHeight)
      if (alpha < 1) continue
      for (let w = 0; w < 9; w++) {
        const lit = variation(i * 11 + w) > 0.68
        ctx.fillStyle = lit ? palette.woodLight : palette.floor
        ctx.globalAlpha = lit ? 0.3 : 0.45
        ctx.fillRect(x + 0.45 + (w % 3) * 1, roof + 0.5 + Math.floor(w / 3) * 1.2, 0.5, 0.65)
      }
    }
  }
  ctx.globalAlpha = 1
}

function drawStreet(ctx: Ctx, left: number, right: number, palette: Palette) {
  ctx.fillStyle = palette.paint
  ctx.fillRect(left, 0, right - left, STREET_AT + 1)
  ctx.fillStyle = palette.woodLight
  ctx.globalAlpha = 0.5
  for (let i = Math.floor(left / 2.4); i * 2.4 < right; i++) ctx.fillRect(i * 2.4, 0.42, 1.2, 0.09)
  ctx.globalAlpha = 1
}

/** What the anchor hangs on. It stands behind the agent, and is safe to touch. */
function drawSupport(ctx: Ctx, { x, y, looks }: Anchor, palette: Palette) {
  ctx.save()
  ctx.translate(x, -y)
  ctx.strokeStyle = palette.wood
  ctx.fillStyle = palette.wood
  ctx.globalAlpha = 0.45
  ctx.lineWidth = 0.12
  const line = (...points: [number, number][]) => {
    ctx.beginPath()
    for (const [px, py] of points) ctx.lineTo(px, py)
    ctx.stroke()
  }
  if (looks === 'crane') {
    for (const mast of [2.2, 2.8]) line([mast, y], [mast, -1.6])
    for (let h = 0; h < y; h += 0.8) line([2.2, y - h], [2.8, y - h - 0.8])
    line([-0.8, -1], [4.2, -1])
    line([-0.8, -1], [2.5, -1.9], [4.2, -1])
    ctx.fillRect(3.4, -1, 0.8, 0.7)
    line([0, -1], [0, 0])
  } else if (looks === 'tower') {
    for (const [foot, leg] of [[-1.3, -0.8], [1.3, 0.8]]) line([foot, y], [leg, -0.4])
    line([-1.1, y / 2], [1.1, y / 2])
    ctx.fillRect(-1.1, -2, 2.2, 1.7)
    ctx.beginPath()
    ctx.moveTo(-1.3, -2)
    ctx.lineTo(0, -2.8)
    ctx.lineTo(1.3, -2)
    ctx.fill()
    line([0, -0.3], [0, 0])
  } else if (looks === 'sign') {
    line([1.6, y], [1.6, -0.9])
    line([1.7, -0.7], [0, -0.7], [0, 0])
    ctx.fillRect(1.5, -0.2, 0.9, 2.6)
    ctx.globalAlpha = 0.9
    ctx.fillStyle = palette.floor
    ctx.font = '700 0.62px Jost, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (const [i, letter] of ['B', 'A', 'R'].entries()) ctx.fillText(letter, 1.95, 0.4 + i * 0.75)
  } else {
    line([1.4, y], [1.4, -0.4], [1.1, -0.7], [0, -0.7], [0, 0])
    ctx.fillStyle = palette.woodLight
    ctx.globalAlpha = 0.1
    circle(ctx, 0, 0, 1.3)
  }
  ctx.restore()
}

function drawAnchor(ctx: Ctx, anchor: Anchor, marked: boolean, agentX: number, agentY: number, palette: Palette) {
  ctx.lineWidth = 0.13
  ctx.strokeStyle = palette.woodLight
  if (marked) {
    ctx.strokeStyle = palette.upcoming
    ctx.lineWidth = 0.06
    ctx.setLineDash([0.25, 0.25])
    ctx.beginPath()
    ctx.moveTo(agentX, -agentY)
    ctx.lineTo(anchor.x, -anchor.y)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.lineWidth = 0.1
    ctx.beginPath()
    ctx.arc(anchor.x, -anchor.y, 0.62, 0, Math.PI * 2)
    ctx.stroke()
    ctx.lineWidth = 0.13
  }
  ctx.beginPath()
  ctx.arc(anchor.x, -anchor.y, 0.27, 0, Math.PI * 2)
  ctx.stroke()
}

function drawLaser(ctx: Ctx, x: number, from: number, to: number, palette: Palette) {
  ctx.strokeStyle = palette.cupRed
  ctx.lineCap = 'round'
  for (const [width, alpha] of [[0.7, 0.18], [0.35, 0.35], [0.14, 1]]) {
    ctx.lineWidth = width
    ctx.globalAlpha = alpha
    ctx.beginPath()
    ctx.moveTo(x, from)
    ctx.lineTo(x, to)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  ctx.lineCap = 'butt'
  // The end is where the opening starts, so it is easy to see.
  ctx.fillStyle = palette.white
  circle(ctx, x, to, 0.2)
}

function drawDrone(ctx: Ctx, drone: Extract<Obstacle, { kind: 'drone' }>, time: number, palette: Palette) {
  // Its path, faintly.
  ctx.strokeStyle = palette.cupRed
  ctx.globalAlpha = 0.25
  ctx.lineWidth = 0.05
  ctx.setLineDash([0.15, 0.3])
  ctx.beginPath()
  if (drone.path === 'circle') ctx.arc(drone.x, -drone.y, DRONE_CIRCLE, 0, Math.PI * 2)
  else {
    ctx.moveTo(drone.x, -drone.y - DRONE_SWING)
    ctx.lineTo(drone.x, -drone.y + DRONE_SWING)
  }
  ctx.stroke()
  ctx.setLineDash([])
  ctx.globalAlpha = 1

  ctx.save()
  const { x, y } = droneAt(drone, time)
  ctx.translate(x, -y)
  ctx.fillStyle = palette.cream
  ctx.fillRect(-0.85, -0.32, 1.7, 0.1)
  for (const side of [-0.8, 0.8]) {
    ctx.globalAlpha = 0.5
    ctx.beginPath()
    ctx.ellipse(side, -0.42, 0.42, 0.07, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  circle(ctx, 0, 0, DRONE_RADIUS * 0.8)
  ctx.fillStyle = palette.cupRed
  circle(ctx, 0, 0.05, 0.24)
  ctx.fillStyle = palette.white
  circle(ctx, -0.07, -0.03, 0.07)
  ctx.restore()
}

function drawHelicopter(ctx: Ctx, run: Run, agentX: number, agentY: number, palette: Palette) {
  const x = run.helicopterX
  const y = -run.helicopterY
  // The searchlight points at the agent.
  const angle = Math.atan2(-agentY - y, agentX - x + 1.5)
  const beam = ctx.createRadialGradient(x - 0.6, y + 0.3, 0, x - 0.6, y + 0.3, 9)
  beam.addColorStop(0, palette.woodLight)
  beam.addColorStop(1, 'transparent')
  ctx.fillStyle = beam
  ctx.globalAlpha = 0.45
  ctx.beginPath()
  ctx.moveTo(x - 0.6, y + 0.3)
  ctx.arc(x - 0.6, y + 0.3, 9, angle - 0.22, angle + 0.22)
  ctx.fill()
  ctx.globalAlpha = 1

  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = palette.paint
  ctx.strokeStyle = palette.wood
  ctx.lineWidth = 0.07
  ctx.beginPath()
  ctx.roundRect(-5.6, -0.4, 3.4, 0.35, 0.15)
  ctx.roundRect(-5.9, -1.1, 0.5, 1.1, 0.1)
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(-1.5, 0, 1.5, 0.95, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = palette.wood
  ctx.globalAlpha = 0.6
  ctx.beginPath()
  ctx.ellipse(-0.85, -0.15, 0.6, 0.45, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.beginPath()
  ctx.moveTo(-1.6, -0.95)
  ctx.lineTo(-1.6, -1.35)
  ctx.moveTo(-2.5, 1.25)
  ctx.lineTo(-0.5, 1.25)
  ctx.moveTo(-2, 0.85)
  ctx.lineTo(-2, 1.25)
  ctx.moveTo(-1, 0.85)
  ctx.lineTo(-1, 1.25)
  ctx.stroke()
  // The blades turn.
  const reach = 0.8 + 1.8 * Math.abs(Math.cos(run.time * 23))
  ctx.beginPath()
  ctx.moveTo(-1.6 - reach, -1.35)
  ctx.lineTo(-1.6 + reach, -1.35)
  ctx.stroke()
  ctx.fillStyle = palette.woodLight
  circle(ctx, -0.6, 0.3, 0.2)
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
  ctx.beginPath()
  ctx.moveTo(x, -y)
  ctx.lineTo(endX, -endY)
  ctx.stroke()
  ctx.lineWidth = 0.11
  ctx.beginPath()
  ctx.arc(endX, -endY, 0.2, 0.2, Math.PI * 1.2)
  ctx.stroke()
}

/** The agent in a black suit, with a light edge against the night. The hand with the hook points along the rope. */
function drawAgent(ctx: Ctx, run: Run, x: number, y: number, palette: Palette) {
  ctx.save()
  ctx.translate(x, -y)
  const { anchor } = run.rope ?? { anchor: null }
  const lean = anchor
    ? Math.atan2(anchor.x - x, anchor.y - y)
    : run.crash
      ? run.y <= AGENT_RADIUS
        ? Math.PI / 2
        : (run.time - run.crash.time) * 5
      : Math.max(-0.5, Math.min(run.speedX * 0.05, 1.1))
  ctx.rotate(lean)

  const limbs = (color: string, wider: number) => {
    ctx.strokeStyle = color
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    const limb = (width: number, points: [number, number][]) => {
      ctx.lineWidth = width + wider
      ctx.beginPath()
      for (const [px, py] of points) ctx.lineTo(px, py)
      ctx.stroke()
    }
    limb(0.2, [[-0.08, 0.35], [-0.3, 0.75], [-0.55, 1.05]])
    limb(0.2, [[0.08, 0.35], [0.22, 0.75], [0.02, 1.15]])
    limb(0.48, [[0, -0.12], [0, 0.32]])
    limb(0.17, anchor ? [[0.12, -0.2], [0.08, -0.95]] : [[0.12, -0.2], [0.6, -0.45]])
    limb(0.17, [[-0.12, -0.2], [-0.5, 0.15]])
  }
  limbs(palette.cream, 0.14)
  limbs(palette.paint, 0)

  // The shirt and the bow tie.
  ctx.fillStyle = palette.white
  ctx.beginPath()
  ctx.moveTo(-0.08, -0.33)
  ctx.lineTo(0.2, -0.33)
  ctx.lineTo(0.07, 0.12)
  ctx.fill()
  ctx.fillStyle = palette.cupRed
  ctx.beginPath()
  ctx.moveTo(-0.09, -0.36)
  ctx.lineTo(0.23, -0.2)
  ctx.lineTo(0.23, -0.36)
  ctx.lineTo(-0.09, -0.2)
  ctx.fill()

  ctx.fillStyle = SKIN
  circle(ctx, 0.04, -0.62, 0.27)
  ctx.fillStyle = palette.paint
  ctx.beginPath()
  ctx.arc(0.04, -0.66, 0.28, Math.PI * 0.85, Math.PI * 1.95)
  ctx.fill()
  // Sunglasses, also at night.
  ctx.beginPath()
  ctx.roundRect(0.04, -0.68, 0.29, 0.12, 0.04)
  ctx.fill()
  ctx.lineCap = 'butt'
  ctx.restore()
}

/** The left edge glows when the helicopter is close. It grows steadily, and never flashes. */
function drawDanger(ctx: Ctx, width: number, height: number, distance: number, palette: Palette) {
  const danger = Math.max(0, Math.min(1 - distance / DANGER, 1))
  if (danger === 0) return
  const glow = ctx.createLinearGradient(0, 0, width * 0.3, 0)
  glow.addColorStop(0, palette.cupRed)
  glow.addColorStop(1, 'transparent')
  ctx.globalAlpha = danger * 0.7
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, width * 0.3, height)
  ctx.globalAlpha = 1
}

/**
 * The particles behind the effects, drawn on a canvas over the whole page.
 * The colours here are drawings of real things (tears, beer, fireworks), so they are not in the palette.
 */
export type EffectKind = 'boo-hoo' | 'pair' | 'lille-meyer' | 'meyer'

/** How long each effect lasts, in milliseconds. */
export const effectMs: Record<EffectKind, number> = { 'boo-hoo': 3000, pair: 2000, 'lille-meyer': 3600, meyer: 6500 }

type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  /** Pixels per second squared, downwards. */
  gravity: number
  /** The share of the speed left after a second. */
  drag: number
  age: number
  life: number
  size: number
  color: string
  shape: 'spark' | 'tear' | 'confetti' | 'bubble' | 'shot'
  angle: number
  spin: number
}

const GOLD = ['#ffe08a', '#ffc53d', '#fff4cf', '#f59f1b']
const POWER = ['#7fd394', '#c9f7a5', '#ffe08a', '#ffffff']
const PARTY = ['#ff4d5e', '#ffc53d', '#4fd66f', '#4db8ff', '#c77dff', '#ffffff', '#ff8ad1']
const RAYS = ['#c81e4a', '#e58a00', '#16803a', '#1668b8', '#7a2fc0', '#17110b']
const TEARS = ['#7cc4ff', '#a9dbff', '#4da3f0']

const between = (min: number, max: number) => min + Math.random() * (max - min)
const pick = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)]

/** Plays an effect around `origin`, the middle of the dice. Returns a function that stops it. */
export function playParticles(canvas: HTMLCanvasElement, kind: EffectKind, origin: { x: number; y: number }) {
  const context = canvas.getContext('2d')
  if (!context) return () => {}
  const ctx = context
  const width = window.innerWidth
  const height = window.innerHeight
  const scale = Math.min(window.devicePixelRatio, 2)
  canvas.width = width * scale
  canvas.height = height * scale
  ctx.scale(scale, scale)

  let particles: Particle[] = []
  const add = (p: Partial<Particle> & Pick<Particle, 'x' | 'y' | 'color'>) =>
    particles.push({
      vx: 0, vy: 0, gravity: 0, drag: 1, age: 0, life: 1, size: 3, shape: 'spark', angle: between(0, 6.3), spin: between(-8, 8), ...p,
    })

  function explode(x: number, y: number, count: number, speed: number, colors: string[]) {
    for (let i = 0; i < count; i++) {
      const direction = between(0, Math.PI * 2)
      const v = speed * between(0.25, 1)
      add({
        x, y, vx: Math.cos(direction) * v, vy: Math.sin(direction) * v, gravity: 260, drag: 0.22,
        life: between(0.7, 1.5), size: between(1.5, 3.5), color: pick(colors),
      })
    }
  }

  /** Rings that spread out from the dice, by the time they start. */
  const rings: { at: number; color: string; size: number }[] = []
  /** Lightning, by the time it strikes. Kept under three flashes a second. */
  const bolts: { at: number; points: [number, number][] }[] = []
  /** What happens at a given time, once. */
  const events: { at: number; run: () => void }[] = []
  /** What happens all the time, with the time since the last frame. */
  let stream: (time: number, dt: number) => void = () => {}
  /** Turns a rate per second into a number for this frame. */
  const times = (rate: number, dt: number) => Math.floor(rate * dt + Math.random())

  if (kind === 'boo-hoo') {
    stream = (time, dt) => {
      if (time > 2.3) return
      // The two dice cry in arcs, and it rains tears.
      for (let i = times(90, dt); i > 0; i--) {
        const side = Math.random() < 0.5 ? -1 : 1
        add({
          x: origin.x + side * between(35, 60), y: origin.y, vx: side * between(40, 230), vy: between(-330, -150),
          gravity: 900, life: 1.6, size: between(3, 7), color: pick(TEARS), shape: 'tear',
        })
      }
      for (let i = times(width / 9, dt); i > 0; i--) {
        add({ x: between(0, width), y: -20, vy: between(420, 700), life: 2, size: between(2, 5), color: pick(TEARS), shape: 'tear' })
      }
    }
  } else if (kind === 'pair') {
    rings.push({ at: 0, color: '#c9f7a5', size: 1 }, { at: 0.18, color: '#7fd394', size: 0.75 }, { at: 0.36, color: '#ffe08a', size: 0.5 })
    events.push({ at: 0, run: () => explode(origin.x, origin.y, 70, 560, POWER) })
    stream = (time, dt) => {
      if (time > 1.3) return
      // Energy rising around the dice.
      for (let i = times(170, dt); i > 0; i--) {
        add({
          x: origin.x + between(-150, 150), y: origin.y + between(60, 190), vy: between(-650, -260), life: between(0.4, 0.9),
          size: between(1.5, 4), color: pick(POWER),
        })
      }
    }
  } else if (kind === 'lille-meyer') {
    for (const at of [0, 0.55, 1.15]) {
      const x = between(width * 0.15, width * 0.85)
      const points: [number, number][] = Array.from({ length: 13 }, (_, i) => {
        const way = i / 12
        return [x + (origin.x - x) * way + (i === 12 ? 0 : between(-26, 26)), origin.y * way]
      })
      bolts.push({ at, points })
      rings.push({ at, color: '#ffe08a', size: 1.2 })
      events.push({ at, run: () => explode(origin.x, origin.y, 120, 900, GOLD) })
    }
    stream = (time, dt) => {
      if (time > 2.6) return
      for (let i = times(110, dt); i > 0; i--) {
        add({
          x: between(0, width), y: height + 10, vy: between(-480, -180), life: between(1, 2.2), size: between(2, 8),
          color: 'rgb(255 236 180 / 0.8)', shape: 'bubble',
        })
      }
    }
  } else {
    // Dark and quiet first, then everything at once when the word hits (see .effect-meyer in play.css).
    events.push({
      at: 0.7,
      run: () => {
        explode(origin.x, origin.y, 260, 1300, PARTY)
        for (const side of [0, 1]) {
          for (let i = 0; i < 90; i++) {
            add({
              x: side * width, y: height * 0.9, vx: (side ? -1 : 1) * between(150, 900), vy: between(-1300, -500), gravity: 800, drag: 0.45,
              life: between(2.5, 4.5), size: between(5, 10), color: pick(PARTY), shape: 'confetti',
            })
          }
        }
      },
    })
    for (let at = 1.2; at < 5.2; at += 0.36) {
      events.push({
        at,
        run: () => explode(between(width * 0.08, width * 0.92), between(height * 0.08, height * 0.65), 75, 620, [pick(PARTY), pick(PARTY), '#ffffff']),
      })
    }
    for (const at of [0.7, 0.9, 1.1, 2.4, 3.8]) rings.push({ at, color: pick(PARTY), size: 1.9 })
    stream = (time, dt) => {
      if (time < 0.7 || time > 5.2) return
      for (let i = times(70, dt); i > 0; i--) {
        add({
          x: between(0, width), y: -20, vx: between(-60, 60), vy: between(120, 320), life: 5, size: between(5, 10), color: pick(PARTY), shape: 'confetti',
        })
      }
      for (let i = times(9, dt); i > 0; i--) {
        add({ x: between(0, width), y: -40, vy: between(260, 480), gravity: 200, life: 4, size: between(15, 26), color: '#e9f6ff', shape: 'shot', spin: between(-4, 4) })
      }
    }
  }

  function draw(p: Particle) {
    ctx.globalAlpha = Math.min(1, (1 - p.age / p.life) * 2.5)
    ctx.fillStyle = p.color
    ctx.strokeStyle = p.color
    if (p.shape === 'spark') {
      // A streak along the way it flies.
      ctx.lineWidth = p.size
      ctx.beginPath()
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035)
      ctx.stroke()
      return
    }
    if (p.shape === 'bubble') {
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(p.x + Math.sin(p.age * 6 + p.angle) * 6, p.y, p.size, 0, Math.PI * 2)
      ctx.stroke()
      return
    }
    ctx.save()
    ctx.translate(p.x, p.y)
    if (p.shape === 'tear') {
      ctx.rotate(Math.atan2(p.vy, p.vx) - Math.PI / 2)
      ctx.beginPath()
      ctx.arc(0, 0, p.size, 0, Math.PI)
      ctx.lineTo(0, -p.size * 2.6)
      ctx.fill()
    } else if (p.shape === 'confetti') {
      ctx.rotate(p.angle)
      // Tumbles, so it looks thin half the time.
      ctx.scale(1, Math.cos(p.age * p.spin))
      ctx.fillRect(-p.size / 2, -p.size, p.size, p.size * 2)
    } else {
      // A shot glass, two thirds full.
      const s = p.size
      ctx.rotate(p.angle * 0.15 + p.age * p.spin * 0.3)
      ctx.fillStyle = '#e8a33a'
      ctx.beginPath()
      ctx.moveTo(-s * 0.46, -s * 0.3)
      ctx.lineTo(s * 0.46, -s * 0.3)
      ctx.lineTo(s * 0.36, s * 0.7)
      ctx.lineTo(-s * 0.36, s * 0.7)
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.moveTo(-s * 0.55, -s * 0.85)
      ctx.lineTo(-s * 0.4, s * 0.85)
      ctx.lineTo(s * 0.4, s * 0.85)
      ctx.lineTo(s * 0.55, -s * 0.85)
      ctx.stroke()
    }
    ctx.restore()
  }

  /** Beer that rises from the bottom of the screen and sinks again. */
  function drawBeer(time: number) {
    const level = Math.sin(Math.min(1, time / 3.3) * Math.PI) * height * 0.38
    if (level < 1) return
    const surface = (x: number, lift: number) => height - level - lift + Math.sin(x / 55 + time * 5) * 9 + Math.sin(x / 23 - time * 7) * 4
    for (const [lift, color] of [[22, '#fff4d6'], [0, 'rgb(233 158 34 / 0.88)']] as const) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.moveTo(0, height)
      for (let x = 0; x <= width + 12; x += 12) ctx.lineTo(x, surface(x, lift))
      ctx.lineTo(width, height)
      ctx.fill()
    }
  }

  /** Turning rays behind everything else, from the moment the word hits. */
  function drawRays(time: number) {
    const fade = Math.min((time - 0.75) / 0.2, (6.4 - time) / 1.2, 1)
    if (fade <= 0) return
    const reach = Math.hypot(width, height)
    const step = (Math.PI * 2) / (RAYS.length * 4)
    ctx.globalAlpha = fade * 0.8
    for (let i = 0; i < RAYS.length * 4; i++) {
      const angle = i * step + time * 0.7
      ctx.fillStyle = RAYS[i % RAYS.length]
      ctx.beginPath()
      ctx.moveTo(origin.x, origin.y)
      ctx.lineTo(origin.x + Math.cos(angle) * reach, origin.y + Math.sin(angle) * reach)
      ctx.lineTo(origin.x + Math.cos(angle + step) * reach, origin.y + Math.sin(angle + step) * reach)
      ctx.fill()
    }
  }

  let frame = 0
  let previous = performance.now()
  let time = 0
  const pendingEvents = [...events].sort((a, b) => a.at - b.at)

  function tick(now: number) {
    const passed = Math.max(0, now - previous) / 1000
    previous = now
    // The time follows the clock, in step with the CSS. A slow frame moves things a little less rather than letting them jump.
    time += passed
    const dt = Math.min(0.05, passed)
    while (pendingEvents.length > 0 && pendingEvents[0].at <= time) pendingEvents.shift()!.run()
    stream(time, dt)

    ctx.clearRect(0, 0, width, height)
    ctx.globalAlpha = 1
    if (kind === 'lille-meyer') drawBeer(time)
    if (kind === 'meyer') drawRays(time)
    for (const p of particles) {
      p.age += dt
      const left = p.drag ** dt
      p.vx *= left
      p.vy = p.vy * left + p.gravity * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
    }
    particles = particles.filter((p) => p.age < p.life && p.y < height + 60)
    particles.forEach(draw)

    for (const ring of rings) {
      const way = (time - ring.at) / 0.8
      if (way < 0 || way > 1) continue
      ctx.globalAlpha = 1 - way
      ctx.strokeStyle = ring.color
      ctx.lineWidth = 14 * (1 - way) + 1
      ctx.beginPath()
      ctx.arc(origin.x, origin.y, (1 - (1 - way) ** 3) * 330 * ring.size, 0, Math.PI * 2)
      ctx.stroke()
    }
    for (const bolt of bolts) {
      const way = (time - bolt.at) / 0.38
      if (way < 0 || way > 1) continue
      ctx.globalAlpha = 1 - way
      ctx.lineJoin = 'round'
      for (const [lineWidth, color] of [[16, 'rgb(255 197 61 / 0.45)'], [5, '#fffbe8']] as const) {
        ctx.lineWidth = lineWidth
        ctx.strokeStyle = color
        ctx.beginPath()
        bolt.points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
        ctx.stroke()
      }
    }

    if (time * 1000 < effectMs[kind]) frame = requestAnimationFrame(tick)
    else ctx.clearRect(0, 0, width, height)
  }
  frame = requestAnimationFrame(tick)

  return () => {
    cancelAnimationFrame(frame)
    ctx.clearRect(0, 0, width, height)
  }
}

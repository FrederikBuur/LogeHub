import { useCallback, useEffect, useRef, useState } from 'react'
import type { Me } from '../../api/me'
import { Waiting } from '../../components/Waiting'
import { Link, paths } from '../../lib/router'
import { speedAt } from './course'
import { draw, readPalette, type Flag } from './draw'
import './runner.css'
import { metres, newRun, press, release, step, STEP, type Run } from './runner'
import { useHighscores, type Highscores } from './useHighscores'

type Phase = 'ready' | 'running' | 'paused' | 'crashed'

/** A late jump must not start a new run. */
const RESTART_AFTER_MS = 500
/** How long the ball is seen bouncing off or falling. */
const CRASH_SECONDS = 1
/** After a slow frame, the game slows down instead of jumping ahead. */
const LONGEST_FRAME = 0.1

const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]

const formatMetres = (distance: number) => `${distance.toLocaleString('da-DK')} m`

/** "Hjem fra Logen": the pong ball rolls home, for one player. See docs/features/side-runner.md. */
export function RunnerPage({ me }: { me: Me }) {
  const { highscores, saveFailed, submit, retry } = useHighscores(me.id)
  const [phase, setPhase] = useState<Phase>('ready')
  /** The best distance since the page was opened, which the list may not have yet. */
  const [bestHere, setBestHere] = useState(0)
  const [result, setResult] = useState({ distance: 0, isBest: false })

  const canvas = useRef<HTMLCanvasElement>(null)
  const counter = useRef<HTMLSpanElement>(null)
  const run = useRef<Run>(newRun(randomSeed()))
  const crashedAt = useRef(0)

  // The list may have the name from before it was changed in the profile.
  const list = highscores.status === 'loaded' ? highscores.list : []
  const nameOf = (member: { id: string; name: string }) => (member.id === me.id ? (me.name ?? member.name) : member.name)
  const savedOwn = list.find((h) => h.member.id === me.id)?.score ?? 0
  const own = Math.max(bestHere, savedOwn)
  const flags: Flag[] = list.filter((h) => h.member.id !== me.id).map((h) => ({ x: h.score, name: nameOf(h.member), own: false }))
  if (own > 0) flags.push({ x: own, name: me.name ?? '', own: true })

  // Not claimed before the list has arrived, which may hold a better one.
  const isNewRecord = result.isBest && highscores.status === 'loaded' && savedOwn <= result.distance

  // The frame loop reads the latest values without starting over.
  const latest = useRef({ flags, own })
  latest.current = { flags, own }

  const crash = useCallback(
    (distance: number) => {
      crashedAt.current = performance.now()
      const isBest = distance > latest.current.own
      setResult({ distance, isBest })
      setPhase('crashed')
      if (isBest) {
        setBestHere(distance)
        submit(distance)
      }
    },
    [submit],
  )

  function start() {
    if (phase === 'crashed' && performance.now() - crashedAt.current < RESTART_AFTER_MS) return
    run.current = newRun(randomSeed())
    setPhase('running')
  }

  // The frame loop: moves the game while it runs, and draws it.
  useEffect(() => {
    const element = canvas.current
    const ctx = element?.getContext('2d')
    if (!element || !ctx) return
    const palette = readPalette(element)
    const movingBackground = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    let last: number | null = null
    let ahead = 0

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop)
      const current = run.current
      const crashShown = current.crash !== null && current.time - current.crash.time > CRASH_SECONDS
      if ((phase === 'running' || phase === 'crashed') && !crashShown) {
        const hadCrashed = current.crash !== null
        ahead += last === null ? 0 : Math.min((now - last) / 1000, LONGEST_FRAME)
        while (ahead >= STEP) {
          step(current)
          ahead -= STEP
        }
        if (current.crash && !hadCrashed) crash(metres(current))
      }
      last = now

      const { clientWidth: width, clientHeight: height } = element
      const density = Math.min(window.devicePixelRatio, 3)
      if (element.width !== Math.round(width * density) || element.height !== Math.round(height * density)) {
        element.width = Math.round(width * density)
        element.height = Math.round(height * density)
      }
      ctx.setTransform(density, 0, 0, density, 0, 0)
      draw(ctx, width, height, { run: current, ahead, speed: speedAt(current.x), flags: latest.current.flags, palette, movingBackground })
      if (counter.current) counter.current.textContent = formatMetres(metres(current))
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [phase, crash])

  // The controls of a run. They work anywhere on the page's keyboard, but only touch and click on the game itself.
  useEffect(() => {
    if (phase !== 'running') return
    const isJump = (event: KeyboardEvent) =>
      (event.code === 'Space' || event.code === 'ArrowUp') && !(event.target instanceof Element && event.target.closest('dialog, input'))
    const down = (event: KeyboardEvent) => {
      if (!isJump(event)) return
      event.preventDefault()
      if (!event.repeat) press(run.current)
    }
    const up = (event: KeyboardEvent) => isJump(event) && release(run.current)
    const letGo = () => release(run.current)
    const pause = () => {
      if (!document.hidden) return
      release(run.current)
      setPhase('paused')
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('pointerup', letGo)
    window.addEventListener('pointercancel', letGo)
    document.addEventListener('visibilitychange', pause)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('pointerup', letGo)
      window.removeEventListener('pointercancel', letGo)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [phase])

  return (
    <div className="runner">
      <Link className="pong-link" href={paths.play()}>
        ← Spil
      </Link>

      <div
        className="runner-stage"
        onPointerDown={(event) => {
          if (phase === 'running' && event.button === 0) press(run.current)
        }}
        onContextMenu={(event) => event.preventDefault()}
      >
        <canvas ref={canvas} className="runner-canvas" aria-hidden="true" />
        {phase !== 'ready' && (
          <p className="runner-score">
            <span ref={counter} className="runner-distance" />
            {own > 0 && <span>Din rekord: {formatMetres(own)}</span>}
          </p>
        )}
        {phase === 'ready' && (
          <div className="runner-overlay">
            <h1 className="pong-title">Hjem fra Logen</h1>
            <p>Tryk for at hoppe. Hold for at hoppe højere.</p>
            <button type="button" className="pong-button" onClick={start}>
              Start
            </button>
          </div>
        )}
        {phase === 'paused' && (
          <div className="runner-overlay">
            <button type="button" className="pong-button" onClick={() => setPhase('running')} autoFocus>
              Tryk for at fortsætte
            </button>
          </div>
        )}
        {phase === 'crashed' && (
          <div className="runner-overlay runner-overlay-crashed" role="status">
            <h1 className="pong-title">{formatMetres(result.distance)}</h1>
            {isNewRecord && <p className="runner-record">Ny rekord!</p>}
            <button type="button" className="pong-button" onClick={start} ref={focusWithoutScrolling}>
              Kør igen
            </button>
          </div>
        )}
      </div>

      {saveFailed && (
        <p className="runner-unsaved" role="alert">
          Din rekord kunne ikke gemmes.{' '}
          <button type="button" className="pong-link" onClick={retry}>
            Prøv igen
          </button>
        </p>
      )}

      <section className="runner-records" aria-labelledby="runner-records">
        <h2 id="runner-records">Rekorder</h2>
        <Records highscores={highscores} meId={me.id} nameOf={nameOf} />
      </section>
    </div>
  )
}

const focusWithoutScrolling = (button: HTMLButtonElement | null) => button?.focus({ preventScroll: true })

type RecordsProps = { highscores: Highscores; meId: string; nameOf: (member: { id: string; name: string }) => string }

function Records({ highscores, meId, nameOf }: RecordsProps) {
  if (highscores.status === 'loading') return <Waiting text="Henter rekorder…" />
  if (highscores.status === 'error') return <p>Rekorderne kunne ikke hentes.</p>
  if (highscores.list.length === 0) return <p>Ingen har sat en rekord endnu.</p>
  return (
    <ol className="runner-list board-box">
      {highscores.list.map(({ member, score }, i) => (
        <li key={member.id} aria-current={member.id === meId ? 'true' : undefined}>
          <span className="runner-place">{i + 1}</span>
          <span className="runner-name">{nameOf(member)}</span>
          <span className="runner-metres">{formatMetres(score)}</span>
        </li>
      ))}
    </ol>
  )
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { countGamePlay } from '../../api/gamePlays'
import type { HighscoreGame } from '../../api/highscores'
import type { Me } from '../../api/me'
import { Waiting } from '../../components/Waiting'
import { prefersReducedMotion } from '../../lib/reducedMotion'
import { Link, paths } from '../../lib/router'
import type { Flag } from './flags'
import './highscore-game.css'
import { readPalette, type Palette } from './palette'
import { STEP } from './step'
import { useHighscores, type Highscores } from './useHighscores'

type Phase = 'ready' | 'running' | 'paused' | 'crashed'

/** A late jump must not start a new run. */
const RESTART_AFTER_MS = 500
/** How long the game is seen moving on after a crash. */
const CRASH_SECONDS = 1
/** After a slow frame, the game slows down instead of jumping ahead. */
const LONGEST_FRAME = 0.1

const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]

const formatMetres = (distance: number) => `${distance.toLocaleString('da-DK')} m`

/** What a run must have. The rest is the game's own. */
type AnyRun = { time: number; crash: { time: number } | null }

export type Scene<Run> = {
  run: Run
  /** The time since the last step, so movement is smooth on screens that do not match the steps. */
  ahead: number
  flags: Flag[]
  palette: Palette
  /** False when the device asks for reduced motion: the background then stands still. */
  movingBackground: boolean
}

/** A game for one player with one control, press and release, where the score is the distance. */
export type DistanceGame<Run extends AnyRun> = {
  key: HighscoreGame
  title: string
  help: string
  again: string
  /** What to do during a run, on the thumb area on phones. */
  hint: string
  newRun: (seed: number) => Run
  /** Moves the run one `STEP` ahead. */
  step: (run: Run) => void
  press: (run: Run) => void
  release: (run: Run) => void
  /** Whether a pause lets go of the control. */
  releaseOnPause: boolean
  metres: (run: Run) => number
  /** Tells how the run ended, in Danish. */
  ending?: (run: Run) => string
  /** Draws one frame. The canvas is `width` by `height` CSS pixels. */
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number, scene: Scene<Run>) => void
}

/** The page of a game with highscores: the game, and the members' records. `game` must stay the same object. */
export function HighscoreGamePage<Run extends AnyRun>({ game, me }: { game: DistanceGame<Run>; me: Me }) {
  const { highscores, saveFailed, submit, retry } = useHighscores(game.key, me.id)
  const [phase, setPhase] = useState<Phase>('ready')
  /** The best distance since the page was opened, which the list may not have yet. */
  const [bestHere, setBestHere] = useState(0)
  const [result, setResult] = useState({ distance: 0, isBest: false, ending: '' })

  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const counter = useRef<HTMLSpanElement>(null)
  const firstRun = useRef<Run | null>(null)
  firstRun.current ??= game.newRun(randomSeed())
  const run = useRef<Run>(firstRun.current)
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
    (distance: number, ending: string) => {
      crashedAt.current = performance.now()
      const isBest = distance > latest.current.own
      setResult({ distance, isBest, ending })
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
    run.current = game.newRun(randomSeed())
    setPhase('running')
    countGamePlay(game.key, [me.id])
    // The records may have been scrolled to.
    window.scrollTo({ top: 0 })
  }

  // The frame loop: moves the game while it runs, and draws it.
  useEffect(() => {
    const element = canvas.current
    const ctx = element?.getContext('2d')
    if (!element || !ctx) return
    const palette = readPalette(element)
    const movingBackground = !prefersReducedMotion()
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
          game.step(current)
          ahead -= STEP
        }
        if (current.crash && !hadCrashed) crash(game.metres(current), game.ending?.(current) ?? '')
      }
      last = now

      const { clientWidth: width, clientHeight: height } = element
      const density = Math.min(window.devicePixelRatio, 3)
      if (element.width !== Math.round(width * density) || element.height !== Math.round(height * density)) {
        element.width = Math.round(width * density)
        element.height = Math.round(height * density)
      }
      ctx.setTransform(density, 0, 0, density, 0, 0)
      game.draw(ctx, width, height, { run: current, ahead, flags: latest.current.flags, palette, movingBackground })
      if (counter.current) counter.current.textContent = formatMetres(game.metres(current))
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [game, phase, crash])

  // The controls of a run. A finger works anywhere on the screen, and a mouse only on the game itself.
  useEffect(() => {
    if (phase !== 'running') return
    const isControl = (event: KeyboardEvent) =>
      (event.code === 'Space' || event.code === 'ArrowUp') && !(event.target instanceof Element && event.target.closest('dialog, input'))
    const down = (event: KeyboardEvent) => {
      if (!isControl(event)) return
      event.preventDefault()
      if (!event.repeat) game.press(run.current)
    }
    const up = (event: KeyboardEvent) => isControl(event) && game.release(run.current)
    /** The finger that holds. With two thumbs, the first one is often lifted after the second is down. */
    let holding: number | null = null
    const touch = (event: PointerEvent) => {
      if (event.button !== 0 || !(event.target instanceof Element) || event.target.closest('a, button, dialog')) return
      if (event.pointerType === 'mouse' && !stage.current?.contains(event.target)) return
      holding = event.pointerId
      game.press(run.current)
    }
    const letGo = (event: PointerEvent) => {
      if (event.pointerId === holding) game.release(run.current)
    }
    const pause = () => {
      if (!document.hidden) return
      if (game.releaseOnPause) game.release(run.current)
      setPhase('paused')
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('pointerdown', touch)
    window.addEventListener('pointerup', letGo)
    window.addEventListener('pointercancel', letGo)
    document.addEventListener('visibilitychange', pause)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('pointerdown', touch)
      window.removeEventListener('pointerup', letGo)
      window.removeEventListener('pointercancel', letGo)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [game, phase])

  return (
    <div className={phase === 'running' ? 'arcade arcade-playing' : 'arcade'} onContextMenu={(event) => phase === 'running' && event.preventDefault()}>
      <Link className="pong-link" href={paths.play()}>
        ← Spil
      </Link>

      <div ref={stage} className="arcade-stage">
        <canvas ref={canvas} className="arcade-canvas" aria-hidden="true" />
        {phase !== 'ready' && (
          <p className="arcade-score">
            <span ref={counter} className="arcade-distance" />
            {own > 0 && <span>Din rekord: {formatMetres(own)}</span>}
          </p>
        )}
        {phase === 'ready' && (
          <div className="arcade-overlay">
            <h1 className="pong-title">{game.title}</h1>
            <p>{game.help}</p>
            <button type="button" className="pong-button" onClick={start}>
              Start
            </button>
          </div>
        )}
        {phase === 'paused' && (
          <div className="arcade-overlay">
            <button type="button" className="pong-button" onClick={() => setPhase('running')} autoFocus>
              Tryk for at fortsætte
            </button>
          </div>
        )}
        {phase === 'crashed' && (
          <div className="arcade-overlay arcade-overlay-crashed" role="status">
            <h1 className="pong-title">{formatMetres(result.distance)}</h1>
            {result.ending && <p className="arcade-ending">{result.ending}</p>}
            {isNewRecord && <p className="arcade-record">Ny rekord!</p>}
            <button type="button" className="pong-button" onClick={start} ref={focusWithoutScrolling}>
              {game.again}
            </button>
          </div>
        )}
      </div>

      {/* On phones: within reach of the thumbs, instead of the buttons in the game. */}
      {phase === 'running' ? (
        <div className="arcade-thumbs" aria-hidden="true">
          {game.hint}
        </div>
      ) : (
        <div className="arcade-thumbs-button">
          <button type="button" className="pong-button" onClick={phase === 'paused' ? () => setPhase('running') : start}>
            {phase === 'ready' ? 'Start' : phase === 'paused' ? 'Fortsæt' : game.again}
          </button>
        </div>
      )}

      {saveFailed && (
        <p className="arcade-unsaved" role="alert">
          Din rekord kunne ikke gemmes.{' '}
          <button type="button" className="pong-link" onClick={retry}>
            Prøv igen
          </button>
        </p>
      )}

      <section className="arcade-records" aria-labelledby="arcade-records">
        <h2 id="arcade-records">Rekorder</h2>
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
    <ol className="arcade-list board-box">
      {highscores.list.map(({ member, score }, i) => (
        <li key={member.id} aria-current={member.id === meId ? 'true' : undefined}>
          <span>{i + 1}</span>
          <span className="arcade-name">{nameOf(member)}</span>
          <span className="arcade-metres">{formatMetres(score)}</span>
        </li>
      ))}
    </ol>
  )
}

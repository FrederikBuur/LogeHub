import { Fragment, type ReactNode } from 'react'
import './pong.css'
import type { PongThrow } from './usePongThrow'

/** The classic beer pong rack: rows of 3, 2 and 1 cups. */
const RACK_ROWS = [3, 2, 1]
export const CUP_COUNT = RACK_ROWS.reduce((sum, n) => sum + n, 0)
/** The single cup at the tip of the rack, closest to the near end. */
export const FRONT_CUP = CUP_COUNT - 1

type Props = {
  pong: PongThrow
  /** Renders one cup. It must have the class `pong-cup` and pass `ref` on, so the ball can find it. */
  renderCup: (index: number, ref: (element: HTMLElement | null) => void) => ReactNode
  /** Names the rack for screen readers. Without it, the rack is decoration and hidden from them. */
  rackLabel?: string
  rackMessage?: ReactNode
  /** The near end, where you stand and throw from: the page's text and controls. */
  nearEnd: ReactNode
  /** Whether the ball waits at the near end. */
  showBall?: boolean
  children?: ReactNode
  /** Above the table, e.g. the signed-in header. */
  header?: ReactNode
  /** Below the table, e.g. the evening pages. */
  below?: ReactNode
}

/**
 * The lodge's own beer pong table seen from above, on a dark floor: a rack of cups at the far end
 * and the page's content at the near end.
 * See docs/features/home-page.md and docs/features/sign-in-page.md.
 */
export function PongTable({ pong, renderCup, rackLabel, rackMessage, nearEnd, showBall = true, children, header, below }: Props) {
  let cupIndex = 0
  return (
    <main className={header || below ? 'pong-floor pong-floor-page' : 'pong-floor'}>
      {header}
      <div className="pong-table" ref={pong.tableRef}>
        <div className="pong-rack" aria-label={rackLabel} aria-hidden={rackLabel ? undefined : true}>
          <svg className="pong-triangle pong-triangle-down" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polygon points="0,0 100,0 50,100" vectorEffect="non-scaling-stroke" />
          </svg>
          <svg className="pong-triangle pong-triangle-across" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polygon points="100,0 100,100 0,50" vectorEffect="non-scaling-stroke" />
          </svg>
          {RACK_ROWS.map((size, row) => (
            <div className="pong-rack-row" key={row}>
              {Array.from({ length: size }, () => {
                const index = cupIndex++
                return (
                  <Fragment key={index}>
                    {renderCup(index, (element) => {
                      pong.cupRefs.current[index] = element
                    })}
                  </Fragment>
                )
              })}
            </div>
          ))}
          {rackMessage}
        </div>

        <div className="pong-near-end">
          {nearEnd}
          <div className="pong-ball" ref={pong.ballRef} hidden={!showBall} aria-hidden="true" />
        </div>

        {children}
      </div>
      {below}
    </main>
  )
}

import type { ReactNode } from 'react'
import { Beer } from '../../components/pong/Beer'
import { PongTable } from '../../components/pong/PongTable'
import { usePongThrow, type PongThrow } from '../../components/pong/usePongThrow'
import { SiteHeader } from '../../components/SiteHeader'

type Props = {
  nearEnd: ReactNode
  /** Pass your own to throw the ball. */
  pong?: PongThrow
  /** The cup the ball landed in, if any. */
  hitCup?: number | null
  /** Signed in: the header shows "Log ud". */
  onSignOut?: () => void
}

/**
 * The pong table before the game: the cups are full of beer, and the photos wait until you are signed in.
 * Used by the sign-in pages. See docs/features/sign-in-page.md.
 */
export function BeerTable({ nearEnd, pong, hitCup = null, onSignOut }: Props) {
  const ownPong = usePongThrow()
  return (
    <PongTable
      pong={pong ?? ownPong}
      header={<SiteHeader onSignOut={onSignOut} />}
      renderCup={(index, ref) => (
        <div className="pong-cup" ref={ref}>
          <Beer />
          {index === hitCup && <span className="pong-cup-ball" />}
        </div>
      )}
      nearEnd={nearEnd}
      showBall={hitCup === null}
    />
  )
}

import type { ReactNode } from 'react'
import { PongTable } from '../../components/pong/PongTable'
import { usePongThrow, type PongThrow } from '../../components/pong/usePongThrow'

type Props = {
  nearEnd: ReactNode
  /** Pass your own to throw the ball. */
  pong?: PongThrow
  /** The cup the ball landed in, if any. */
  hitCup?: number | null
}

/**
 * The pong table before the game: the cups are full of beer, and the photos wait until you are signed in.
 * Used by the sign-in pages. See docs/features/sign-in-page.md.
 */
export function BeerTable({ nearEnd, pong, hitCup = null }: Props) {
  const ownPong = usePongThrow()
  return (
    <PongTable
      pong={pong ?? ownPong}
      renderCup={(index, ref) => (
        <div className="pong-cup pong-cup-beer" ref={ref}>
          {index === hitCup && <span className="pong-cup-ball" />}
        </div>
      )}
      nearEnd={nearEnd}
      showBall={hitCup === null}
    />
  )
}

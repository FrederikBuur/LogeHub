import { ChevronIcon } from '../../components/icons'
import { Link, paths } from '../../lib/router'

/** Under the "Spil" tab: the games that can be played on the site. */
export function PlayList({ meyerInProgress }: { meyerInProgress: boolean }) {
  return (
    <>
      <div className="board-heading">
        <h2>Spil</h2>
      </div>
      <ul className="evening-list board-box games-list">
        <li>
          <Link className="evening-row" href={paths.meyer()}>
            <span className="evening-row-theme">Meyer med åbne terninger</span>
            <span className="evening-row-small">{meyerInProgress ? 'I gang' : '2-6 spillere'}</span>
            <ChevronIcon />
          </Link>
        </li>
      </ul>
    </>
  )
}

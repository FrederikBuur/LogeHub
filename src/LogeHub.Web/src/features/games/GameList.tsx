import { ChevronIcon } from '../../components/icons'
import { Waiting } from '../../components/Waiting'
import { Link, paths } from '../../lib/router'
import type { Games } from './useGames'

/** Below the table, under the "Spilleregler" tab: all games in one list, sorted by name, "Nyt spil" sits in the tab row (see HomePage). */
export function GameList({ games }: { games: Games }) {
  return (
    <>
      <div className="board-heading">
        <h2>Spilleregler</h2>
        {games.status === 'loaded' && <span>{games.games.length} spil</span>}
      </div>
      {games.status === 'loading' ? (
        <Waiting text="Henter spil…" />
      ) : games.status === 'error' ? (
        <p className="pong-lead">Spillene kunne ikke hentes.</p>
      ) : games.games.length === 0 ? (
        <p className="pong-lead">Ingen spil endnu.</p>
      ) : (
        <ul className="evening-list board-box games-list">
          {games.games.map((game) => (
            <li key={game.id}>
              <Link className="evening-row" href={paths.game(game.id)}>
                <span className="evening-row-cell">
                  <span className="evening-row-theme">{game.name}</span>
                  {game.players && <span className="evening-row-small">{game.players} spillere</span>}
                </span>
                <ChevronIcon />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

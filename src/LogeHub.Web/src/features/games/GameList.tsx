import { Waiting } from '../../components/Waiting'
import { Link, paths } from '../../lib/router'
import type { Games } from './useGames'

/** Below the table: all games in one list, sorted by name, with "Nyt spil". */
export function GameList({ games }: { games: Games }) {
  return (
    <>
      <div className="games-heading">
        <h1 className="pong-title">Spilleregler</h1>
        <Link className="pong-button" href={paths.newGame()}>
          Nyt spil
        </Link>
      </div>
      {games.status === 'loading' ? (
        <Waiting text="Henter spil…" />
      ) : games.status === 'error' ? (
        <p className="pong-lead">Spillene kunne ikke hentes.</p>
      ) : games.games.length === 0 ? (
        <p className="pong-lead">Ingen spil endnu.</p>
      ) : (
        <ul className="evening-list games-list">
          {games.games.map((game) => (
            <li key={game.id}>
              <Link className="evening-row" href={paths.game(game.id)}>
                <span className="evening-row-theme">{game.name}</span>
                {game.players && <span className="evening-host">{game.players} spillere</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

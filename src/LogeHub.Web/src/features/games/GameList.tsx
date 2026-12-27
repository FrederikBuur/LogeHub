import { ChevronIcon } from '../../components/icons'
import { Waiting } from '../../components/Waiting'
import { Link, paths } from '../../lib/router'
import type { Games } from './useGames'

/** Below the table, under "Regler" in the "Spil" tab: the rules of all games in one list, sorted by name. */
export function GameList({ games }: { games: Games }) {
  return (
    <>
      <h2 className="visually-hidden">Spilleregler</h2>
      {games.status === 'loaded' && games.games.length > 0 && <p className="board-count">{games.games.length} spil</p>}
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
                <span className="evening-row-theme">{game.name}</span>
                {game.players && <span className="evening-row-small">{game.players} spillere</span>}
                <ChevronIcon />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

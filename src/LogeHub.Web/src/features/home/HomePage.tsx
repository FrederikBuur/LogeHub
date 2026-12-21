import type { ReactNode } from 'react'
import type { Me } from '../../api/me'
import { EveningDialog } from '../evenings/EveningDialog'
import { EveningForm } from '../evenings/EveningForm'
import { EveningLists } from '../evenings/EveningLists'
import { EveningPage } from '../evenings/EveningPage'
import '../evenings/evenings.css'
import { TableOverview } from '../evenings/TableOverview'
import { useOverview } from '../evenings/useOverview'
import { EditGameForm, GameForm } from '../games/GameForm'
import { GameList } from '../games/GameList'
import { GamePage } from '../games/GamePage'
import '../games/games.css'
import { useGames } from '../games/useGames'
import { Link, navigate, paths, useRoute } from '../../lib/router'
import './home.css'
import { PhotoTable } from './PhotoTable'

/**
 * The signed-in page: a header, the beer pong table with photos and the overview, and a board below
 * with the evening lists or the games. Evenings and games open, are created and are edited in a popup.
 * The header and table stay mounted between pages. See docs/features/evenings.md and game-rules.md.
 */
export function HomePage({ me, onSignOut }: { me: Me; onSignOut: () => void }) {
  const route = useRoute()
  const { overview, reload } = useOverview()
  const { games, reload: reloadGames } = useGames()
  const onGames = route.page === 'games' || route.page === 'new-game' || route.page === 'game' || route.page === 'edit-game'

  const board =
    route.page === 'not-found' ? (
      <>
        <h1 className="pong-title">Siden findes ikke.</h1>
        <Link className="pong-link" href={paths.evenings()}>
          ← Alle aftener
        </Link>
      </>
    ) : onGames ? (
      <GameList games={games} />
    ) : (
      <EveningLists overview={overview} />
    )

  let dialog: { key: string; content: ReactNode } | null = null
  if (route.page === 'new-evening') {
    dialog = { key: 'new', content: <EveningForm meId={me.id} overview={overview} onChanged={reload} /> }
  } else if (route.page === 'evening' || route.page === 'edit-evening') {
    dialog = {
      key: route.id,
      content:
        route.page === 'edit-evening' ? (
          <EveningForm key="edit" id={route.id} meId={me.id} overview={overview} onChanged={reload} />
        ) : (
          <EveningPage key="view" id={route.id} overview={overview} onChanged={reload} />
        ),
    }
  } else if (route.page === 'new-game') {
    dialog = { key: 'new-game', content: <GameForm onChanged={reloadGames} /> }
  } else if (route.page === 'game' || route.page === 'edit-game') {
    dialog = {
      key: route.id,
      content:
        route.page === 'edit-game' ? (
          <EditGameForm key="edit" id={route.id} onChanged={reloadGames} />
        ) : (
          <GamePage key="view" id={route.id} onChanged={reloadGames} />
        ),
    }
  }

  return (
    <PhotoTable
      header={
        <header className="site-header">
          <Link className="site-logo" href={paths.evenings()}>
            Logen
          </Link>
          <div className="site-user">
            <span className="site-user-name">{me.name}</span>
            <button type="button" className="site-sign-out" onClick={onSignOut}>
              Log ud
            </button>
          </div>
        </header>
      }
      nearEnd={<TableOverview overview={overview} />}
      below={
        <section className="pong-board" aria-label={onGames ? 'Spilleregler' : 'Aftener'}>
          {route.page !== 'not-found' && (
            <div className="board-tabs">
              <nav className="board-tabs-links" aria-label="Sider">
                <Link className="board-tab" href={paths.evenings()} aria-current={onGames ? undefined : 'page'}>
                  Aftener
                </Link>
                <Link className="board-tab" href={paths.games()} aria-current={onGames ? 'page' : undefined}>
                  Spilleregler
                </Link>
              </nav>
              {onGames && (
                <Link className="pong-button board-tabs-action" href={paths.newGame()}>
                  Nyt spil
                </Link>
              )}
            </div>
          )}
          {board}
          {dialog && (
            <EveningDialog
              key={dialog.key}
              label={onGames ? 'Spil' : 'Aften'}
              onClose={() => navigate(onGames ? paths.games() : paths.evenings())}
            >
              {dialog.content}
            </EveningDialog>
          )}
        </section>
      }
    />
  )
}

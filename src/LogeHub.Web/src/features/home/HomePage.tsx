import { useState, type ReactNode } from 'react'
import type { Me } from '../../api/me'
import { NameForm } from '../auth/NameForm'
import { PasskeyOffer } from '../auth/PasskeyOffer'
import { DialogHeader, EveningDialog } from '../evenings/EveningDialog'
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
import { AddPhotosButton } from '../photos/AddPhotosButton'
import { PhotoGrid } from '../photos/PhotoGrid'
import { usePhotos } from '../photos/usePhotos'
import { MeyerPage } from '../play/MeyerPage'
import '../play/play.css'
import { PlayList } from '../play/PlayList'
import { useMeyer } from '../play/useMeyer'
import { Link, navigate, paths, useRoute } from '../../lib/router'
import { CalendarIcon, DiceIcon, PhotoIcon, PlusIcon } from '../../components/icons'
import { SiteHeader } from '../../components/SiteHeader'
import './home.css'
import { PhotoTable } from './PhotoTable'

/**
 * The signed-in page: a header, the beer pong table with photos and the overview, and a board below
 * with the evening lists, the games to play and their rules, or the photos. Evenings and rules open, are created and are edited in a popup.
 * "Ny aften", "Nye regler" or "Tilføj billeder" floats in the bottom right corner, following the selected tab.
 * Meyer is played in the popup too.
 * The header and table stay mounted between pages. See docs/features/evenings.md, game-rules.md, playable-games.md and photo-upload.md.
 */
export function HomePage({ me, onMeChanged, onSignOut }: { me: Me; onMeChanged: (me: Me) => void; onSignOut: () => void }) {
  const [changingName, setChangingName] = useState(false)
  const route = useRoute()
  const { overview, reload } = useOverview()
  const { games, reload: reloadGames } = useGames()
  const { photos, upload, add: addPhotos, remove: removePhoto } = usePhotos()
  const { game: meyer, setGame: setMeyer } = useMeyer()
  const onPlay = route.page === 'play' || route.page === 'meyer'
  const onGames = route.page === 'games' || route.page === 'new-game' || route.page === 'game' || route.page === 'edit-game'
  const onPhotos = route.page === 'photos'

  const board =
    route.page === 'not-found' ? (
      <>
        <h1 className="pong-title">Siden findes ikke.</h1>
        <Link className="pong-link" href={paths.evenings()}>
          ← Alle aftener
        </Link>
      </>
    ) : onPlay || onGames ? (
      <>
        <nav className="board-switch" aria-label="Spil">
          <Link href={paths.play()} aria-current={onPlay ? 'page' : undefined}>
            Spil
          </Link>
          <Link href={paths.games()} aria-current={onGames ? 'page' : undefined}>
            Regler
          </Link>
        </nav>
        {onPlay ? <PlayList meyerInProgress={meyer !== null} /> : <GameList games={games} />}
      </>
    ) : onPhotos ? (
      <PhotoGrid photos={photos} upload={upload} onDelete={removePhoto} />
    ) : (
      <EveningLists overview={overview} />
    )

  // One floating button, which adds to the selected tab.
  const addHref = onGames ? paths.newGame() : paths.newEvening()
  const addLabel = onGames ? 'Nye regler' : 'Ny aften'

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
  } else if (route.page === 'meyer') {
    dialog = { key: 'meyer', content: <MeyerPage game={meyer} onChange={setMeyer} /> }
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
      photos={photos}
      header={<SiteHeader name={me.name} onChangeName={() => setChangingName(true)} onSignOut={onSignOut} />}
      nearEnd={<TableOverview overview={overview} />}
      below={
        <section className="pong-board" aria-label={onPlay || onGames ? 'Spil' : onPhotos ? 'Billeder' : 'Aftener'}>
          <PasskeyOffer />
          {route.page !== 'not-found' && (
            <div className="board-tabs">
              <nav className="board-tabs-links" aria-label="Sider">
                <Link className="board-tab" href={paths.evenings()} aria-current={onPlay || onGames || onPhotos ? undefined : 'page'}>
                  <CalendarIcon /> Aftener
                </Link>
                <Link className="board-tab" href={paths.play()} aria-current={onPlay || onGames ? 'page' : undefined}>
                  <DiceIcon /> Spil
                </Link>
                <Link className="board-tab" href={paths.photos()} aria-current={onPhotos ? 'page' : undefined}>
                  <PhotoIcon /> Billeder
                </Link>
              </nav>
            </div>
          )}
          {board}
          {onPhotos ? (
            <AddPhotosButton upload={upload} onAdd={addPhotos} />
          ) : (
            route.page !== 'not-found' &&
            !onPlay && (
              <Link className="pong-button board-add" href={addHref}>
                <PlusIcon /> {addLabel}
              </Link>
            )
          )}
          {dialog && (
            <EveningDialog
              key={dialog.key}
              label={onPlay ? 'Meyer' : onGames ? 'Spilleregler' : 'Aften'}
              onClose={() => navigate(onPlay ? paths.play() : onGames ? paths.games() : paths.evenings())}
            >
              {dialog.content}
            </EveningDialog>
          )}
          {changingName && (
            <EveningDialog label="Skift navn" onClose={() => setChangingName(false)}>
              <DialogHeader title="Skift navn" />
              <NameForm
                initialName={me.name ?? ''}
                onSaved={(updated) => {
                  onMeChanged(updated)
                  // The evenings and the rotation show the name too.
                  reload()
                  setChangingName(false)
                }}
              />
            </EveningDialog>
          )}
        </section>
      }
    />
  )
}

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
import { useMembers } from '../evenings/useMembers'
import { useOverview } from '../evenings/useOverview'
import { EditGameForm, GameForm } from '../games/GameForm'
import { GameList } from '../games/GameList'
import { GamePage } from '../games/GamePage'
import '../games/games.css'
import { useGames } from '../games/useGames'
import { JokeForm } from '../jokes/JokeForm'
import { JokeList } from '../jokes/JokeList'
import { useJokes } from '../jokes/useJokes'
import { AddPhotosButton } from '../photos/AddPhotosButton'
import { PhotoGrid } from '../photos/PhotoGrid'
import { usePhotos } from '../photos/usePhotos'
import { RsvpReminder } from '../rsvps/RsvpReminder'
import { useRsvps } from '../rsvps/useRsvps'
import { MeyerPage } from '../play/MeyerPage'
import '../play/play.css'
import { PlayList } from '../play/PlayList'
import { useMeyer } from '../play/useMeyer'
import { HookPage } from '../hook/HookPage'
import { RunnerPage } from '../runner/RunnerPage'
import { Link, navigate, paths, useRoute } from '../../lib/router'
import { CalendarIcon, DiceIcon, LaughIcon, PlusIcon } from '../../components/icons'
import { SiteHeader } from '../../components/SiteHeader'
import './home.css'
import { PhotoTable } from './PhotoTable'

/**
 * The signed-in page: a header, the beer pong table with photos and the overview, and a board below
 * with the evening lists, the games to play and their rules, or the memories (jokes and photos).
 * Evenings, rules and jokes open in a popup, and the games are played on pages of their own, without the table.
 * One button, e.g. "Ny aften", follows what the board shows. It floats in the bottom right corner on wide screens,
 * and stays within the board on phones.
 * The header and table stay mounted between pages.
 * See docs/features/evenings.md, game-rules.md, playable-games.md, side-runner.md, grappling-hook.md, photo-upload.md, jokes.md and rsvp.md.
 */
export function HomePage({ me, onMeChanged, onSignOut }: { me: Me; onMeChanged: (me: Me) => void; onSignOut: () => void }) {
  const [profileOpen, setProfileOpen] = useState(false)
  const route = useRoute()
  const { overview, reload: reloadOverview } = useOverview()
  const { rsvps, reload: reloadRsvps } = useRsvps()
  const { members, reload: reloadMembers } = useMembers()
  // Who is coming follows the evenings: their dates, their hosts and which ones there are.
  const reload = () => {
    reloadOverview()
    reloadRsvps()
  }
  const { games, reload: reloadGames } = useGames()
  const { jokes, reload: reloadJokes } = useJokes()
  const { photos, upload, add: addPhotos, remove: removePhoto, addMissingSmall } = usePhotos()
  const { game: meyer, setGame: setMeyer } = useMeyer()
  const onPlay = route.page === 'play'
  const onGames = route.page === 'games' || route.page === 'new-game' || route.page === 'game' || route.page === 'edit-game'
  const onJokes = route.page === 'jokes' || route.page === 'new-joke' || route.page === 'edit-joke'
  const onPhotos = route.page === 'photos'
  const onMemories = onJokes || onPhotos
  // A joke added from an evening's popup goes back to it.
  const jokeBackHref = route.page === 'new-joke' && route.eveningId ? paths.evening(route.eveningId) : paths.jokes()

  const board =
    route.page === 'not-found' ? (
      <>
        <h1 className="pong-title">Siden findes ikke.</h1>
        <Link className="pong-link" href={paths.evenings()}>
          ← Alle aftener
        </Link>
      </>
    ) : onPlay ? (
      <PlayList meyerInProgress={meyer !== null} />
    ) : onGames ? (
      <GameList games={games} />
    ) : onJokes ? (
      <JokeList jokes={jokes} overview={overview} />
    ) : onPhotos ? (
      <PhotoGrid photos={photos} upload={upload} onDelete={removePhoto} onShown={addMissingSmall} />
    ) : (
      <EveningLists overview={overview} />
    )

  // One floating button, which adds to the selected tab.
  const addHref = onGames ? paths.newGame() : onJokes ? paths.newJoke() : paths.newEvening()
  const addLabel = onGames ? 'Nye regler' : onJokes ? 'Ny joke' : 'Ny aften'

  let dialog: { key: string; content: ReactNode } | null = null
  if (route.page === 'new-evening') {
    dialog = { key: 'new', content: <EveningForm meId={me.id} members={members} overview={overview} rsvps={rsvps} onChanged={reload} /> }
  } else if (route.page === 'evening' || route.page === 'edit-evening') {
    dialog = {
      key: route.id,
      content:
        route.page === 'edit-evening' ? (
          <EveningForm
            key="edit"
            id={route.id}
            meId={me.id}
            members={members}
            overview={overview}
            rsvps={rsvps}
            onChanged={reload}
          />
        ) : (
          <EveningPage
            key="view"
            id={route.id}
            meId={me.id}
            overview={overview}
            jokes={jokes}
            rsvps={rsvps}
            onChanged={reload}
            onAnswered={reloadRsvps}
          />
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
  } else if (route.page === 'new-joke' || route.page === 'edit-joke') {
    dialog = {
      key: route.page,
      content: (
        <JokeForm
          id={route.page === 'edit-joke' ? route.id : undefined}
          eveningId={route.page === 'new-joke' ? route.eveningId : undefined}
          jokes={jokes}
          members={members}
          overview={overview}
          backHref={jokeBackHref}
          onChanged={reloadJokes}
        />
      ),
    }
  }

  const header = (
    <SiteHeader user={{ name: me.name ?? '', onOpenProfile: () => setProfileOpen(true) }} onSignOut={onSignOut} />
  )
  const profileDialog = profileOpen && (
    <EveningDialog label="Profil" onClose={() => setProfileOpen(false)}>
      <DialogHeader title="Profil" />
      <NameForm
        initialName={me.name ?? ''}
        onSaved={(updated) => {
          onMeChanged(updated)
          // The evenings, the rotation, the answers, the jokes and the forms show the name too.
          reload()
          reloadMembers()
          reloadJokes()
          setProfileOpen(false)
        }}
      />
    </EveningDialog>
  )

  if (route.page === 'meyer' || route.page === 'runner' || route.page === 'hook') {
    return (
      <main className="pong-floor pong-floor-page">
        {header}
        {route.page === 'meyer' && <MeyerPage game={meyer} members={members} onChange={setMeyer} />}
        {route.page === 'runner' && <RunnerPage me={me} />}
        {route.page === 'hook' && <HookPage me={me} />}
        {profileDialog}
      </main>
    )
  }

  return (
    <PhotoTable
      photos={photos}
      header={header}
      nearEnd={<TableOverview overview={overview} rsvps={rsvps} meId={me.id} />}
      below={
        <section className="pong-board" aria-label={onPlay || onGames ? 'Spil' : onMemories ? 'Minder' : 'Aftener'}>
          <RsvpReminder meId={me.id} overview={overview} rsvps={rsvps} onChanged={reload} otherwise={<PasskeyOffer />} />
          {route.page !== 'not-found' && (
            <div className="board-tabs">
              <nav className="board-tabs-links" aria-label="Sider">
                <Link className="board-tab" href={paths.evenings()} aria-current={onPlay || onGames || onMemories ? undefined : 'page'}>
                  <CalendarIcon /> Aftener
                </Link>
                <Link className="board-tab" href={paths.play()} aria-current={onPlay || onGames ? 'page' : undefined}>
                  <DiceIcon /> Spil
                </Link>
                <Link className="board-tab" href={paths.jokes()} aria-current={onMemories ? 'page' : undefined}>
                  <LaughIcon /> Minder
                </Link>
              </nav>
            </div>
          )}
          {(onPlay || onGames) && (
            <nav className="type-choice" aria-label="Spil">
              <Link className="type-choice-option" href={paths.play()} aria-current={onPlay ? 'page' : undefined}>
                Spil
              </Link>
              <Link className="type-choice-option" href={paths.games()} aria-current={onGames ? 'page' : undefined}>
                Regler
              </Link>
            </nav>
          )}
          {onMemories && (
            <nav className="type-choice" aria-label="Minder">
              <Link className="type-choice-option" href={paths.jokes()} aria-current={onJokes ? 'page' : undefined}>
                Jokes
              </Link>
              <Link className="type-choice-option" href={paths.photos()} aria-current={onPhotos ? 'page' : undefined}>
                Billeder
              </Link>
            </nav>
          )}
          {board}
          {route.page !== 'not-found' && !onPlay && (
            <div className="board-add-track">
              {onPhotos ? (
                <AddPhotosButton upload={upload} onAdd={addPhotos} />
              ) : (
                <Link className="pong-button board-add" href={addHref}>
                  <PlusIcon /> {addLabel}
                </Link>
              )}
            </div>
          )}
          {dialog && (
            <EveningDialog
              key={dialog.key}
              label={onGames ? 'Spilleregler' : onJokes ? 'Joke' : 'Aften'}
              onClose={() =>
                navigate(onGames ? paths.games() : onJokes ? jokeBackHref : paths.evenings())
              }
            >
              {dialog.content}
            </EveningDialog>
          )}
          {profileDialog}
        </section>
      }
    />
  )
}

import { useState } from 'react'
import { ApiError } from '../../api/client'
import { deleteEvening, themeLabel } from '../../api/evenings'
import { Waiting } from '../../components/Waiting'
import { formatDanishDate, todayInDenmark } from '../../lib/dates'
import { Link, navigate, paths } from '../../lib/router'
import { JokeText } from '../jokes/JokeList'
import type { Jokes } from '../jokes/useJokes'
import { RsvpSection } from '../rsvps/RsvpSection'
import type { Rsvps } from '../rsvps/useRsvps'
import { ConfirmDelete, DialogHeader } from './EveningDialog'
import type { Overview } from './useOverview'

const deleteErrors: Record<string, string> = {
  evening_in_past: 'Datoen er gået, så den kan ikke slettes.',
  evening_has_jokes: 'Der er jokes fra aftenen, så den kan ikke slettes.',
}

type Props = {
  id: string
  meId: string
  overview: Overview
  jokes: Jokes
  rsvps: Rsvps
  onChanged: () => void
  onAnswered: () => void
}

/** One evening or event in the popup, with who is coming, its jokes, edit and delete. Past ones cannot be deleted. */
export function EveningPage({ id, meId, overview, jokes, rsvps, onChanged, onAnswered }: Props) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  if (overview.status === 'loading') return <Waiting text="Henter aftenen…" />
  const evening = overview.status === 'loaded' ? overview.evenings.find((e) => e.id === id) : undefined
  if (!evening) {
    return <h1 className="pong-title">{overview.status === 'error' ? 'Aftenen kunne ikke hentes.' : 'Aftenen findes ikke.'}</h1>
  }

  const today = todayInDenmark()
  const canDelete = evening.date >= today
  const eveningJokes = jokes.status === 'loaded' ? jokes.jokes.filter((joke) => joke.eveningId === id) : []

  async function handleDelete() {
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteEvening(id)
      onChanged()
      navigate(paths.evenings(), { replace: true })
    } catch (e) {
      const code = e instanceof ApiError ? e.code : undefined
      setDeleteError((code && deleteErrors[code]) ?? 'Det kunne ikke slettes. Prøv igen.')
      setDeleting(false)
      setConfirming(false)
    }
  }

  if (confirming) {
    return (
      <ConfirmDelete
        title={evening.type === 'event' ? 'Slet arrangementet?' : 'Slet aftenen?'}
        subject={`${formatDanishDate(evening.date)} · ${evening.type === 'event' ? evening.name : evening.host.name}`}
        deleting={deleting}
        onDelete={handleDelete}
        onCancel={() => setConfirming(false)}
      />
    )
  }

  return (
    <>
      <DialogHeader section="Aftener" title={evening.type === 'event' ? evening.name : themeLabel(evening)} />
      <p className="dialog-lead">
        {formatDanishDate(evening.date)} ·{' '}
        {evening.type === 'event' ? <span className="event-name">Arrangement</span> : `Sæson ${evening.season}`}
      </p>
      {evening.type === 'evening' && <p className="dialog-text">Vært: {evening.host.name}</p>}
      {evening.type === 'event' && evening.place && <p className="dialog-text">Sted: {evening.place}</p>}
      {evening.type === 'evening' && evening.themeHidden && (
        <p className="dialog-note">Temaet afsløres dagen efter aftenen.</p>
      )}
      <RsvpSection
        eveningId={id}
        past={evening.date < today}
        meId={meId}
        rsvps={rsvps}
        onAnswered={onAnswered}
        onOutdated={onChanged}
      />
      {evening.date <= today && (
        <section className="evening-jokes">
          <div className="evening-jokes-top">
            <h2>Jokes</h2>
            <Link className="pong-link" href={paths.newJoke(id)}>
              Tilføj joke
            </Link>
          </div>
          {eveningJokes.length > 0 ? (
            <ul className="evening-list board-box">
              {eveningJokes.map((joke) => (
                <li key={joke.id} className="joke joke-plain">
                  <JokeText joke={joke} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="dialog-note">
              {jokes.status === 'loading' ? 'Henter jokes…' : jokes.status === 'error' ? 'Jokes kunne ikke hentes.' : 'Ingen jokes endnu.'}
            </p>
          )}
        </section>
      )}
      <hr className="dialog-line" />
      <div className="evening-actions">
        <Link className="pong-button" href={paths.editEvening(evening.id)}>
          Rediger
        </Link>
        {canDelete && (
          <button type="button" className="pong-button pong-button-danger" onClick={() => setConfirming(true)}>
            Slet
          </button>
        )}
      </div>
      {deleteError && (
        <p className="pong-error" role="alert">
          {deleteError}
        </p>
      )}
    </>
  )
}

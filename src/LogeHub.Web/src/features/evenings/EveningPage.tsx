import { useState } from 'react'
import { ApiError } from '../../api/client'
import { deleteEvening, themeLabel } from '../../api/evenings'
import { Waiting } from '../../components/Waiting'
import { formatDanishDate, todayInDenmark } from '../../lib/dates'
import { Link, navigate, paths } from '../../lib/router'
import type { Overview } from './useOverview'

const deleteErrors: Record<string, string> = {
  evening_in_past: 'Datoen er gået, så den kan ikke slettes.',
}

/** One evening or event in the popup, with edit and delete. Past ones cannot be deleted. */
export function EveningPage({ id, overview, onChanged }: { id: string; overview: Overview; onChanged: () => void }) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  if (overview.status === 'loading') return <Waiting text="Henter aftenen…" />
  const evening = overview.status === 'loaded' ? overview.evenings.find((e) => e.id === id) : undefined
  if (!evening) {
    return <h1 className="pong-title">{overview.status === 'error' ? 'Aftenen kunne ikke hentes.' : 'Aftenen findes ikke.'}</h1>
  }

  const canDelete = evening.date >= todayInDenmark()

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

  return (
    <>
      {evening.type === 'event' ? (
        <>
          <p className="evening-kicker">
            {formatDanishDate(evening.date)} · <span className="event-name">Arrangement</span>
          </p>
          <h1 className="pong-title evening-theme">{evening.name}</h1>
          {evening.place && (
            <p className="pong-lead">
              Sted: <strong>{evening.place}</strong>
            </p>
          )}
        </>
      ) : (
        <>
          <p className="evening-kicker">
            {formatDanishDate(evening.date)} · Sæson {evening.season}
          </p>
          <h1 className="pong-title evening-theme">{themeLabel(evening)}</h1>
          {evening.themeHidden && <p className="pong-lead">Temaet afsløres dagen efter aftenen.</p>}
          <p className="pong-lead">
            Vært: <strong>{evening.host.name}</strong>
          </p>
        </>
      )}

      {confirming ? (
        <div className="evening-confirm" role="group" aria-labelledby="confirm-delete">
          <p id="confirm-delete" className="evening-confirm-text">
            {evening.type === 'event' ? 'Slet arrangementet?' : 'Slet aftenen?'}
          </p>
          <div className="evening-actions">
            <button type="button" className="pong-button pong-button-danger" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Sletter…' : 'Ja, slet'}
            </button>
            <button type="button" className="pong-link" onClick={() => setConfirming(false)} disabled={deleting} autoFocus>
              Fortryd
            </button>
          </div>
        </div>
      ) : (
        <div className="evening-actions">
          <Link className="pong-button" href={paths.editEvening(evening.id)}>
            Rediger
          </Link>
          {canDelete && (
            <button type="button" className="pong-link" onClick={() => setConfirming(true)}>
              Slet
            </button>
          )}
        </div>
      )}
      {deleteError && (
        <p className="pong-error" role="alert">
          {deleteError}
        </p>
      )}
    </>
  )
}

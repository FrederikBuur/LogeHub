import { useState } from 'react'
import { ApiError } from '../../api/client'
import { deleteEvening, themeLabel } from '../../api/evenings'
import { Waiting } from '../../components/Waiting'
import { formatDanishDate, todayInDenmark } from '../../lib/dates'
import { Link, navigate, paths } from '../../lib/router'
import { ConfirmDelete, DialogHeader } from './EveningDialog'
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

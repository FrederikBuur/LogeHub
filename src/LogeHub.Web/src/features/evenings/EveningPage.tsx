import { useEffect, useState } from 'react'
import { ApiError } from '../../api/client'
import { deleteEvening, getEvening, type Evening } from '../../api/evenings'
import { formatDanishDate, todayInDenmark } from '../../lib/dates'
import { Link, navigate, paths } from '../../lib/router'

type State = { status: 'loading' } | { status: 'not-found' } | { status: 'error' } | { status: 'loaded'; evening: Evening }

const deleteErrors: Record<string, string> = {
  evening_in_past: 'Aftenen er overstået og kan ikke slettes.',
}

/** One evening, with edit and delete. Past evenings cannot be deleted. */
export function EveningPage({ id }: { id: string }) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getEvening(id)
      .then((evening) => !cancelled && setState({ status: 'loaded', evening }))
      .catch((e) => {
        if (cancelled) return
        setState({ status: e instanceof ApiError && e.status === 404 ? 'not-found' : 'error' })
      })
    return () => {
      cancelled = true
    }
  }, [id])

  const back = (
    <Link className="pong-link" href={paths.evenings()}>
      ← Alle aftener
    </Link>
  )

  if (state.status === 'loading') return <p className="pong-lead">Henter aftenen…</p>
  if (state.status !== 'loaded') {
    return (
      <>
        {back}
        <h1 className="pong-title">{state.status === 'not-found' ? 'Aftenen findes ikke.' : 'Aftenen kunne ikke hentes.'}</h1>
      </>
    )
  }

  const { evening } = state
  const canDelete = evening.date >= todayInDenmark()

  async function handleDelete() {
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteEvening(evening.id)
      navigate(paths.evenings(), { replace: true })
    } catch (e) {
      const code = e instanceof ApiError ? e.code : undefined
      setDeleteError((code && deleteErrors[code]) ?? 'Aftenen kunne ikke slettes. Prøv igen.')
      setDeleting(false)
      setConfirming(false)
    }
  }

  return (
    <>
      {back}
      <p className="evening-kicker">{formatDanishDate(evening.date)}</p>
      <h1 className="pong-title evening-theme">{evening.theme}</h1>
      <p className="pong-lead">
        Vært: <strong>{evening.host.name}</strong>
      </p>

      {confirming ? (
        <div className="evening-confirm" role="group" aria-labelledby="confirm-delete">
          <p id="confirm-delete" className="evening-confirm-text">
            Slet aftenen?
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

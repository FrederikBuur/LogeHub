import { useEffect, useState } from 'react'
import { getEvenings, type Evening } from '../../api/evenings'
import { formatDanishDate, todayInDenmark } from '../../lib/dates'
import { Link, paths } from '../../lib/router'

type State = { status: 'loading' } | { status: 'error' } | { status: 'loaded'; evenings: Evening[] }

/** Home: the next evening highlighted, then upcoming and past evenings. See docs/features/evenings.md. */
export function EveningsOverview({ onSignOut }: { onSignOut: () => void }) {
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    getEvenings()
      .then((evenings) => !cancelled && setState({ status: 'loaded', evenings }))
      .catch(() => !cancelled && setState({ status: 'error' }))
    return () => {
      cancelled = true
    }
  }, [])

  const actions = (
    <div className="evening-actions">
      <Link className="pong-button" href={paths.newEvening()}>
        Ny aften
      </Link>
      <button type="button" className="pong-link" onClick={onSignOut}>
        Log ud
      </button>
    </div>
  )

  if (state.status === 'loading') {
    return <p className="pong-lead">Henter aftener…</p>
  }
  if (state.status === 'error') {
    return (
      <>
        <p className="pong-error" role="alert">
          Aftenerne kunne ikke hentes.
        </p>
        {actions}
      </>
    )
  }

  const today = todayInDenmark()
  // The API sorts by date, ascending.
  const [next, ...upcoming] = state.evenings.filter((e) => e.date >= today)
  const past = state.evenings.filter((e) => e.date < today).reverse()

  return (
    <>
      {next ? (
        <section className="evening-next" aria-labelledby="next-heading">
          <h1 id="next-heading" className="evening-kicker">
            Næste aften
          </h1>
          <Link className="evening-next-card" href={paths.evening(next.id)}>
            <span className="evening-next-date">{formatDanishDate(next.date)}</span>
            <span className="evening-next-theme">{next.theme}</span>
            <span className="evening-host">Vært: {next.host.name}</span>
          </Link>
        </section>
      ) : (
        <h1 className="pong-title">{state.evenings.length === 0 ? 'Ingen aftener endnu.' : 'Ingen kommende aftener.'}</h1>
      )}

      {actions}

      <EveningList title="Kommende" evenings={upcoming} />
      <EveningList title="Tidligere" evenings={past} />
    </>
  )
}

function EveningList({ title, evenings }: { title: string; evenings: Evening[] }) {
  if (evenings.length === 0) return null
  return (
    <section className="evening-section">
      <h2 className="evening-kicker">{title}</h2>
      <ul className="evening-list">
        {evenings.map((evening) => (
          <li key={evening.id}>
            <Link className="evening-row" href={paths.evening(evening.id)}>
              <span className="evening-row-date">{formatDanishDate(evening.date)}</span>
              <span className="evening-row-theme">{evening.theme}</span>
              <span className="evening-host">Vært: {evening.host.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

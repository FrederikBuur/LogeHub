import { Waiting } from '../../components/Waiting'
import { formatDanishDate, todayInDenmark } from '../../lib/dates'
import { Link, paths } from '../../lib/router'
import type { Overview } from './useOverview'

/** The near end of the table: the next evening or event. An evening's theme is left out, since it is secret to all but the host. "Ny aften" floats over the page (see HomePage). */
export function TableOverview({ overview }: { overview: Overview }) {
  if (overview.status === 'loading') return <Waiting text="Henter aftener…" />
  if (overview.status === 'error') {
    return (
      <p className="pong-error" role="alert">
        Aftenerne kunne ikke hentes.
      </p>
    )
  }

  const today = todayInDenmark()
  const next = overview.evenings.find((e) => e.date >= today)

  if (!next) {
    return <h1 className="pong-title">{overview.evenings.length === 0 ? 'Ingen aftener endnu.' : 'Ingen kommende aftener.'}</h1>
  }

  return (
    <section className="evening-next" aria-labelledby="next-heading">
      <h1 id="next-heading" className="evening-kicker">
        {next.type === 'event' ? 'Næste arrangement' : 'Næste aften'}
      </h1>
      <Link className="evening-next-card" href={paths.evening(next.id)}>
        <span className="evening-next-date">{formatDanishDate(next.date)}</span>
        <span className="evening-host">{next.type === 'event' ? next.name : `Vært: ${next.host.name}`}</span>
      </Link>
    </section>
  )
}

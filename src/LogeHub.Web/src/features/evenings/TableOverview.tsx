import { Waiting } from '../../components/Waiting'
import { themeLabel } from '../../api/evenings'
import { formatDanishDate, todayInDenmark } from '../../lib/dates'
import { Link, paths } from '../../lib/router'
import { RotationStatus } from './RotationStatus'
import type { Overview } from './useOverview'

/** The near end of the table: the next evening, the season's rotation and "Ny aften". */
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

  return (
    <>
      {next ? (
        <section className="evening-next" aria-labelledby="next-heading">
          <h1 id="next-heading" className="evening-kicker">
            Næste aften
          </h1>
          <Link className="evening-next-card" href={paths.evening(next.id)}>
            <span className="evening-next-date">{formatDanishDate(next.date)}</span>
            <span className="evening-next-theme">{themeLabel(next)}</span>
            <span className="evening-host">Vært: {next.host.name}</span>
          </Link>
        </section>
      ) : (
        <h1 className="pong-title">{overview.evenings.length === 0 ? 'Ingen aftener endnu.' : 'Ingen kommende aftener.'}</h1>
      )}

      <RotationStatus rotation={overview.rotation} />

      <Link className="pong-button" href={paths.newEvening()}>
        Ny aften
      </Link>
    </>
  )
}

import { themeLabel } from '../../api/evenings'
import { Waiting } from '../../components/Waiting'
import { ArrowIcon, LockIcon } from '../../components/icons'
import { formatNextDanishDate, todayInDenmark } from '../../lib/dates'
import { Link, paths } from '../../lib/router'
import { isComing, membersFor, type Rsvps } from '../rsvps/useRsvps'
import { RotationStatus } from './RotationStatus'
import type { Overview } from './useOverview'

/** The near end of the table: the next evening or event with who is coming, and the current season's rotation. "Ny aften" floats over the page (see HomePage). */
export function TableOverview({ overview, rsvps, meId }: { overview: Overview; rsvps: Rsvps; meId: string }) {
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
  const members = next && membersFor(rsvps, next.id)
  const unanswered = members?.some((m) => m.id === meId && m.status === 'no_answer')

  return (
    <div className="table-cards">
      {next ? (
        <Link className="evening-next-card" href={paths.evening(next.id)}>
          <span className="evening-next-top">
            <h1 className="evening-next-heading">{next.type === 'event' ? 'Næste arrangement' : 'Næste aften'}</h1>
            {next.type === 'evening' && <span>Sæson {next.season}</span>}
          </span>
          <span className="evening-next-date">{formatNextDanishDate(next.date)}</span>
          <span className="evening-host">{next.type === 'event' ? next.name : `Vært: ${next.host.name}`}</span>
          <span className="evening-next-bottom">
            {next.type === 'event' ? (
              <span className="evening-next-detail">{next.place && `Sted: ${next.place}`}</span>
            ) : (
              <span className="evening-next-detail with-icon">
                {next.themeHidden && <LockIcon />} <span className="evening-next-detail">{themeLabel(next)}</span>
              </span>
            )}
            <span className="evening-next-rsvp">
              {members && (unanswered ? 'Kommer du?' : `${members.filter(isComing).length} kommer`)}
              <ArrowIcon />
            </span>
          </span>
        </Link>
      ) : (
        <h1 className="pong-title">{overview.evenings.length === 0 ? 'Ingen aftener endnu.' : 'Ingen kommende aftener.'}</h1>
      )}
      <RotationStatus rotation={overview.rotation} />
    </div>
  )
}

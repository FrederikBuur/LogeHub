import { themeLabel, type Evening } from '../../api/evenings'
import { Waiting } from '../../components/Waiting'
import { formatDanishDate, todayInDenmark } from '../../lib/dates'
import { Link, paths } from '../../lib/router'
import type { Overview } from './useOverview'

/** Below the table on the home page: upcoming evenings after the next one, and past evenings. */
export function EveningLists({ overview }: { overview: Overview }) {
  if (overview.status === 'loading') return <Waiting text="Henter aftener…" />
  if (overview.status === 'error') return <p className="pong-lead">Aftenerne kunne ikke hentes.</p>

  const today = todayInDenmark()
  // The API sorts by date, ascending. The next evening is on the table.
  const upcoming = overview.evenings.filter((e) => e.date >= today).slice(1)
  const past = overview.evenings.filter((e) => e.date < today).reverse()

  if (upcoming.length === 0 && past.length === 0) {
    return <p className="pong-lead">Ingen andre aftener endnu.</p>
  }

  return (
    <div className="evening-lists">
      <EveningList title="Kommende" evenings={upcoming} />
      <EveningList title="Tidligere" evenings={past} />
    </div>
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
              <span className="evening-row-date">
                {formatDanishDate(evening.date)} · Sæson {evening.season}
              </span>
              <span className="evening-row-theme">{themeLabel(evening)}</span>
              <span className="evening-host">Vært: {evening.host.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

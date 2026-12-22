import { themeLabel, type Evening } from '../../api/evenings'
import { Waiting } from '../../components/Waiting'
import { formatDanishDate, todayInDenmark } from '../../lib/dates'
import { Link, paths } from '../../lib/router'
import { RotationStatus } from './RotationStatus'
import type { Overview } from './useOverview'

/**
 * Below the table: the current season's rotation, and every evening, grouped by season with the newest season first.
 * Each season can be expanded and collapsed; the current season starts expanded.
 */
export function EveningLists({ overview }: { overview: Overview }) {
  if (overview.status === 'loading') return <Waiting text="Henter aftener…" />
  if (overview.status === 'error') return <p className="pong-lead">Aftenerne kunne ikke hentes.</p>
  if (overview.evenings.length === 0) return <p className="pong-lead">Ingen aftener endnu.</p>

  const today = todayInDenmark()
  // The API sorts by date, ascending; reversed, each season lists its latest evening first.
  const seasons = new Map<number, Evening[]>()
  for (const evening of [...overview.evenings].reverse()) {
    seasons.set(evening.season, [...(seasons.get(evening.season) ?? []), evening])
  }
  const newestFirst = [...seasons.entries()].sort(([a], [b]) => b - a)

  return (
    <div className="evening-lists">
      <RotationStatus rotation={overview.rotation} />
      {newestFirst.map(([season, evenings]) => (
        <details key={season} className="evening-season" open={season === overview.rotation.season}>
          <summary className="evening-season-summary">
            <span className="evening-kicker">Sæson {season}</span>
            <span className="evening-season-count">
              {evenings.length} {evenings.length === 1 ? 'aften' : 'aftener'}
            </span>
          </summary>
          <ul className="evening-list">
            {evenings.map((evening) => (
              <li key={evening.id}>
                <Link className="evening-row" href={paths.evening(evening.id)}>
                  <span className="evening-row-date">
                    {formatDanishDate(evening.date)}
                    {evening.date >= today && <span className="evening-row-upcoming"> · Kommende</span>}
                  </span>
                  <span className="evening-row-theme">{themeLabel(evening)}</span>
                  <span className="evening-host">Vært: {evening.host.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  )
}

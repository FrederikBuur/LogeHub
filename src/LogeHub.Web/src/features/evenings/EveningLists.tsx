import { themeLabel, type Evening, type LodgeEvening } from '../../api/evenings'
import { Waiting } from '../../components/Waiting'
import { formatDanishDate, todayInDenmark } from '../../lib/dates'
import { Link, paths } from '../../lib/router'
import { RotationStatus } from './RotationStatus'
import type { Overview } from './useOverview'

/**
 * Below the table: the current season's rotation, and every evening, grouped by season with the newest season first.
 * Each season can be expanded and collapsed; the current season starts expanded.
 * Events have no season: they are listed by date among the evenings around them, and are not counted.
 */
export function EveningLists({ overview }: { overview: Overview }) {
  if (overview.status === 'loading') return <Waiting text="Henter aftener…" />
  if (overview.status === 'error') return <p className="pong-lead">Aftenerne kunne ikke hentes.</p>
  if (overview.evenings.length === 0) return <p className="pong-lead">Ingen aftener endnu.</p>

  const today = todayInDenmark()
  const seasons = groupBySeason(overview.evenings, overview.rotation.season)
  const newestFirst = [...seasons.entries()].sort(([a], [b]) => b - a)

  return (
    <div className="evening-lists">
      <RotationStatus rotation={overview.rotation} />
      {newestFirst.map(([season, evenings]) => {
        const count = evenings.filter((e) => e.type === 'evening').length
        return (
          <details key={season} className="evening-season" open={season === overview.rotation.season}>
            <summary className="evening-season-summary">
              <span className="evening-kicker">Sæson {season}</span>
              <span className="evening-season-count">
                {count} {count === 1 ? 'aften' : 'aftener'}
              </span>
            </summary>
            <ul className="evening-list">
              {evenings.map((evening) => (
                <li key={evening.id}>
                  <Link className="evening-row" href={paths.evening(evening.id)}>
                    <span className="evening-row-date">
                      {formatDanishDate(evening.date)}
                      {evening.date >= today && <span className="evening-row-upcoming"> · Kommende</span>}
                      {evening.type === 'event' && (
                        <>
                          {' '}
                          <span className="event-tag">Arrangement</span>
                        </>
                      )}
                    </span>
                    {evening.type === 'event' ? (
                      <>
                        <span className="evening-row-theme event-name">{evening.name}</span>
                        {evening.place && <span className="evening-host">Sted: {evening.place}</span>}
                      </>
                    ) : (
                      <>
                        <span className="evening-row-theme">{themeLabel(evening)}</span>
                        <span className="evening-host">Vært: {evening.host.name}</span>
                      </>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        )
      })}
    </div>
  )
}

/**
 * The evenings and events by season, latest first within each. An event goes with the latest evening before it,
 * or with the first evening when there is none before it. Without any evenings, events go in the current season.
 */
function groupBySeason(evenings: Evening[], currentSeason: number) {
  const seasons = new Map<number, Evening[]>()
  let season = evenings.find((e): e is LodgeEvening => e.type === 'evening')?.season ?? currentSeason
  // The API sorts by date, ascending.
  for (const evening of evenings) {
    if (evening.type === 'evening') season = evening.season
    seasons.set(season, [evening, ...(seasons.get(season) ?? [])])
  }
  return seasons
}

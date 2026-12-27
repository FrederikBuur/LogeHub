import { themeLabel, type Evening } from '../../api/evenings'
import type { Joke } from '../../api/jokes'
import { Waiting } from '../../components/Waiting'
import { formatShortDanishDate } from '../../lib/dates'
import { Link, paths } from '../../lib/router'
import type { Overview } from '../evenings/useOverview'
import './jokes.css'
import type { Jokes } from './useJokes'

/** Below the table, under "Minder": all jokes in a box per evening or event, newest first. A joke opens for editing. */
export function JokeList({ jokes, overview }: { jokes: Jokes; overview: Overview }) {
  return (
    <>
      <h2 className="visually-hidden">Jokes</h2>
      {jokes.status === 'loaded' && jokes.jokes.length > 0 && (
        <p className="board-count">
          {jokes.jokes.length} {jokes.jokes.length === 1 ? 'joke' : 'jokes'}
        </p>
      )}
      {jokes.status === 'error' || overview.status === 'error' ? (
        <p className="pong-lead">Jokes kunne ikke hentes.</p>
      ) : jokes.status === 'loading' || overview.status === 'loading' ? (
        <Waiting text="Henter jokes…" />
      ) : jokes.jokes.length === 0 ? (
        <p className="pong-lead">Ingen jokes endnu.</p>
      ) : (
        <div className="evening-lists">
          {/* The API sorts the evenings by date, ascending. */}
          {[...overview.evenings].reverse().map((evening) => {
            const ours = jokes.jokes.filter((joke) => joke.eveningId === evening.id)
            return ours.length > 0 && <EveningJokes key={evening.id} evening={evening} jokes={ours} />
          })}
        </div>
      )}
    </>
  )
}

function EveningJokes({ evening, jokes }: { evening: Evening; jokes: Joke[] }) {
  return (
    <section className="board-box">
      <h3 className="joke-heading">
        {evening.type === 'event' ? <span className="event-name">{evening.name}</span> : <span>{themeLabel(evening)}</span>}
        <span className="evening-row-date">
          {formatShortDanishDate(evening.date)} {evening.date.slice(0, 4)}
        </span>
      </h3>
      <ul className="evening-list">
        {jokes.map((joke) => (
          <li key={joke.id} className="joke">
            <Link className="joke-link" href={paths.editJoke(joke.id)}>
              <JokeText joke={joke} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** What was said and, if known, by whom. */
export function JokeText({ joke }: { joke: Joke }) {
  return (
    <>
      <span className="joke-text">“{joke.text}”</span>
      {joke.saidBy && <span className="evening-row-small">{joke.saidBy.name}</span>}
    </>
  )
}

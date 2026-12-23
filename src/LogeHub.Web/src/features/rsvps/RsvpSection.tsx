import { useState } from 'react'
import { ApiError } from '../../api/client'
import { setRsvp, type RsvpMember, type RsvpStatus } from '../../api/rsvps'
import './rsvps.css'
import { isComing, membersFor, type Rsvps } from './useRsvps'

type Props = {
  eveningId: string
  /** The date has passed: the answers are shown, but cannot be changed. */
  past: boolean
  meId: string
  rsvps: Rsvps
  /** Fetches the answers again. */
  onAnswered: () => void
  /** Fetches the evenings and the answers again, when the evening turned out to have changed. */
  onOutdated: () => void
}

/** In the popup of an evening or event: your own answer, and everyone else's below it. See docs/features/rsvp.md. */
export function RsvpSection({ eveningId, past, meId, rsvps, onAnswered, onOutdated }: Props) {
  // The answer just saved, shown until the next one, so it does not wait for the list.
  const [saved, setSaved] = useState<boolean | null>(null)
  const [changing, setChanging] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetched = membersFor(rsvps, eveningId)
  if (!fetched) {
    // Past ones without answers, e.g. from before there were any, have nothing to show.
    if (past) return null
    return <p className="dialog-note">{rsvps.status === 'error' ? 'Svarene kunne ikke hentes.' : 'Henter svar…'}</p>
  }

  const members = fetched.map((m): RsvpMember =>
    m.id === meId && m.status !== 'host' && saved !== null ? { ...m, status: saved ? 'coming' : 'not_coming' } : m,
  )
  const count = members.filter(isComing).length

  if (past) {
    return (
      <section className="rsvp">
        <div className="rsvp-head rsvp-head-quiet">
          <h2>{count} sagde ja</h2>
        </div>
        <MemberList members={members} labels={{ host: 'Vært', coming: '', not_coming: 'Sagde nej', no_answer: 'Svarede ikke' }} />
      </section>
    )
  }

  async function answer(coming: boolean) {
    setSaving(true)
    setError(null)
    try {
      await setRsvp(eveningId, coming)
      setSaved(coming)
      setChanging(false)
      onAnswered()
    } catch (e) {
      const inPast = e instanceof ApiError && e.code === 'evening_in_past'
      setError(inPast ? 'Datoen er gået, så du kan ikke svare længere.' : 'Dit svar kunne ikke gemmes. Prøv igen.')
      // Someone else moved it, deleted it or made you the host.
      if (e instanceof ApiError && (e.status === 404 || e.status === 409)) {
        setSaved(null)
        onOutdated()
      }
    } finally {
      setSaving(false)
    }
  }

  const mine = members.find((m) => m.id === meId)?.status ?? 'no_answer'
  const asking = mine === 'no_answer' || (changing && mine !== 'host')
  const countText = `${count} kommer`

  return (
    <section className="rsvp">
      {asking ? (
        <div className="rsvp-head">
          <div className="rsvp-head-top">
            <h2>Kommer du?</h2>
            <span>{countText}</span>
          </div>
          <div className="rsvp-answers">
            {/* Focus follows the question when "Skift" opened it. */}
            <button type="button" className="rsvp-yes" disabled={saving} autoFocus={changing} onClick={() => answer(true)}>
              Ja, jeg kommer
            </button>
            <button type="button" className="rsvp-no" disabled={saving} onClick={() => answer(false)}>
              Nej
            </button>
          </div>
          {error && (
            <p className="pong-error" role="alert">
              {error}
            </p>
          )}
        </div>
      ) : (
        <div className={mine === 'not_coming' ? 'rsvp-head rsvp-head-quiet' : 'rsvp-head'}>
          <div className="rsvp-head-answered">
            <Mark status={mine} />
            <div>
              <h2 role="status">{mine === 'host' ? 'Du er vært' : mine === 'coming' ? 'Du kommer' : 'Du kommer ikke'}</h2>
              <span>{countText}</span>
            </div>
            {mine !== 'host' && (
              <button type="button" className="rsvp-change" autoFocus={saved !== null} onClick={() => setChanging(true)}>
                Skift
              </button>
            )}
          </div>
        </div>
      )}
      <MemberList
        members={members.filter((m) => m.id !== meId)}
        labels={{ host: 'Vært', coming: '', not_coming: 'Kommer ikke', no_answer: 'Mangler svar' }}
      />
    </section>
  )
}

/** The host first, then those coming, those without an answer and those not coming. By name within each. */
const order: RsvpStatus[] = ['host', 'coming', 'no_answer', 'not_coming']

function MemberList({ members, labels }: { members: RsvpMember[]; labels: Record<RsvpStatus, string> }) {
  return (
    <ul>
      {order
        .flatMap((status) => members.filter((m) => m.status === status))
        .map((member) => (
          <li key={member.id}>
            <Mark status={member.status} />
            <span className="rsvp-name">{member.name}</span>
            {/* The check mark says it for those coming. */}
            {labels[member.status] ? <small>{labels[member.status]}</small> : <span className="visually-hidden">Ja</span>}
          </li>
        ))}
    </ul>
  )
}

function Mark({ status }: { status: RsvpStatus }) {
  return (
    <svg className={`rsvp-mark rsvp-mark-${status}`} viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="8.5" />
      {(status === 'host' || status === 'coming') && <path d="M5.8 10.4 8.7 13.2 14.4 7" />}
      {status === 'not_coming' && <path d="m6.8 6.8 6.4 6.4M13.2 6.8l-6.4 6.4" />}
    </svg>
  )
}

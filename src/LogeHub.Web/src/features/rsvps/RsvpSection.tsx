import { useState } from 'react'
import { ApiError } from '../../api/client'
import { setRsvp } from '../../api/rsvps'
import './rsvps.css'
import { isComing, membersFor, type Rsvps } from './useRsvps'

type Props = {
  eveningId: string
  meId: string
  rsvps: Rsvps
  /** Fetches the answers again. */
  onAnswered: () => void
  /** Fetches the evenings and the answers again, when the evening turned out to have changed. */
  onOutdated: () => void
}

/** In the popup of an evening or event ahead: your own answer, and who is coming. See docs/features/rsvp.md. */
export function RsvpSection({ eveningId, meId, rsvps, onAnswered, onOutdated }: Props) {
  // The answer just saved, shown until the next one, so the buttons do not wait for the list.
  const [saved, setSaved] = useState<boolean | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetched = membersFor(rsvps, eveningId)
  if (!fetched) {
    return (
      <section className="rsvp">
        <h2>Hvem kommer?</h2>
        <p className="dialog-note">{rsvps.status === 'error' ? 'Svarene kunne ikke hentes.' : 'Henter svar…'}</p>
      </section>
    )
  }

  const members = fetched.map((m) =>
    m.id === meId && m.status !== 'host' && saved !== null ? { ...m, status: saved ? ('coming' as const) : ('not_coming' as const) } : m,
  )
  const myStatus = members.find((m) => m.id === meId)?.status
  const groups = [
    { label: 'Kommer', members: members.filter(isComing).sort((a, b) => Number(b.status === 'host') - Number(a.status === 'host')) },
    { label: 'Kommer ikke', members: members.filter((m) => m.status === 'not_coming') },
    { label: 'Mangler svar', members: members.filter((m) => m.status === 'no_answer') },
  ].filter((group) => group.members.length > 0)

  async function answer(coming: boolean) {
    setSaving(true)
    setError(null)
    try {
      await setRsvp(eveningId, coming)
      setSaved(coming)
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

  return (
    <section className="rsvp">
      <h2 id="rsvp-heading">Hvem kommer?</h2>
      {myStatus === 'host' ? (
        <p className="dialog-note">Du er vært, så du kommer.</p>
      ) : (
        <div className="type-choice" role="group" aria-labelledby="rsvp-heading">
          <button
            type="button"
            className="type-choice-option"
            aria-pressed={myStatus === 'coming'}
            disabled={saving}
            onClick={() => answer(true)}
          >
            Kommer
          </button>
          <button
            type="button"
            className="type-choice-option"
            aria-pressed={myStatus === 'not_coming'}
            disabled={saving}
            onClick={() => answer(false)}
          >
            Kommer ikke
          </button>
        </div>
      )}
      {error && (
        <p className="pong-error" role="alert">
          {error}
        </p>
      )}
      <dl className="rsvp-groups">
        {groups.map((group) => (
          <div key={group.label}>
            <dt>
              {group.label} ({group.members.length})
            </dt>
            {group.members.map((member) => (
              <dd key={member.id}>
                {member.name}
                {member.status === 'host' && ' (vært)'}
              </dd>
            ))}
          </div>
        ))}
      </dl>
    </section>
  )
}

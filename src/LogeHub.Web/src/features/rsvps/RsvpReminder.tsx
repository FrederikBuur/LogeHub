import { useEffect, useState, type ReactNode } from 'react'
import type { Evening } from '../../api/evenings'
import { setRsvp } from '../../api/rsvps'
import { BottomBar } from '../../components/BottomBar'
import { formatDanishDate, todayInDenmark } from '../../lib/dates'
import { Link, paths } from '../../lib/router'
import type { Overview } from '../evenings/useOverview'
import { membersFor, type Rsvps } from './useRsvps'

/** Set after "Ikke nu", until the browser tab is closed: the next visit asks again. */
const LATER_KEY = 'logehub.rsvpLater'

/** How long the saved answer shows before the bar asks about the next one, so a double tap does not answer both. */
const CONFIRM_MS = 1200

function askLater() {
  try {
    return sessionStorage.getItem(LATER_KEY) !== null
  } catch {
    return false
  }
}

type Props = {
  meId: string
  overview: Overview
  rsvps: Rsvps
  /** Fetches the evenings and the answers again. */
  onChanged: () => void
  /** The bar to show when no answer has been asked for, so there is only one at a time. */
  otherwise: ReactNode
}

/** A bar asking for your answer to the first evening or event ahead that is missing it, then the next. See docs/features/rsvp.md. */
export function RsvpReminder({ meId, overview, rsvps, onChanged, otherwise }: Props) {
  const [later, setLater] = useState(askLater)
  // Answered here, so the bar moves on without waiting for the answers to be fetched again.
  const [answered, setAnswered] = useState<string[]>([])
  /** The answer just saved, shown for a moment. */
  const [confirmed, setConfirmed] = useState<{ evening: Evening; coming: boolean } | null>(null)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [hasAsked, setHasAsked] = useState(false)

  const today = todayInDenmark()
  const unanswered =
    later || overview.status !== 'loaded'
      ? undefined
      : overview.evenings.find(
          (e) =>
            e.date >= today &&
            !answered.includes(e.id) &&
            membersFor(rsvps, e.id)?.some((m) => m.id === meId && m.status === 'no_answer'),
        )
  const evening = confirmed?.evening ?? unanswered
  const asking = evening !== undefined

  useEffect(() => {
    if (asking) setHasAsked(true)
  }, [asking])

  useEffect(() => {
    if (!confirmed) return
    const timer = setTimeout(() => setConfirmed(null), CONFIRM_MS)
    return () => clearTimeout(timer)
  }, [confirmed])

  if (!evening) {
    // Wait for the answers, so one bar does not replace another, and do not ask for more right after this one.
    const loading = overview.status === 'loading' || rsvps.status === 'loading'
    return loading || hasAsked ? null : otherwise
  }

  async function answer(evening: Evening, coming: boolean) {
    setSaving(true)
    setFailed(false)
    try {
      await setRsvp(evening.id, coming)
      setAnswered((ids) => [...ids, evening.id])
      setConfirmed({ evening, coming })
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
      // Also after an error: someone may have moved or deleted it.
      onChanged()
    }
  }

  function dismiss() {
    try {
      sessionStorage.setItem(LATER_KEY, '1')
    } catch {
      // Storage can be unavailable (e.g. private mode); then it asks again on the next page load.
    }
    setLater(true)
  }

  return (
    <BottomBar label="Mangler dit svar">
      <div className="bottom-bar-text">
        <h2 role={confirmed ? 'status' : undefined}>{!confirmed ? 'Kommer du?' : confirmed.coming ? 'Du kommer' : 'Du kommer ikke'}</h2>
        <p className="dialog-note">
          <Link className="rsvp-reminder-link" href={paths.evening(evening.id)}>
            {evening.type === 'event' ? evening.name : `Aften hos ${evening.host.name}`}
          </Link>
          , {formatDanishDate(evening.date)}
        </p>
        {failed && (
          <p className="pong-error" role="alert">
            Dit svar kunne ikke gemmes. Prøv igen.
          </p>
        )}
      </div>
      {/* Hidden rather than removed while the answer shows, so the bar keeps its height. */}
      <div className="bottom-bar-actions" style={{ visibility: confirmed ? 'hidden' : undefined }}>
        <button type="button" className="pong-button" disabled={saving} onClick={() => answer(evening, true)}>
          Ja, jeg kommer
        </button>
        <button type="button" className="pong-button pong-button-secondary" disabled={saving} onClick={() => answer(evening, false)}>
          Nej
        </button>
        <button type="button" className="pong-button pong-button-secondary" disabled={saving} onClick={dismiss}>
          Ikke nu
        </button>
      </div>
    </BottomBar>
  )
}

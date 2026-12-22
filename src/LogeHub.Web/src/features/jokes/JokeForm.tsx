import { useEffect, useState, type FormEvent } from 'react'
import { ApiError } from '../../api/client'
import { themeLabel, type Evening } from '../../api/evenings'
import { createJoke, deleteJoke, updateJoke, type Joke } from '../../api/jokes'
import { getMembers, type Member } from '../../api/members'
import { ChevronIcon } from '../../components/icons'
import { Waiting } from '../../components/Waiting'
import { formatShortDanishDate, todayInDenmark } from '../../lib/dates'
import { Link, navigate } from '../../lib/router'
import { ConfirmDelete, DialogHeader } from '../evenings/EveningDialog'
import type { Overview } from '../evenings/useOverview'
import './jokes.css'
import type { Jokes } from './useJokes'

type Field = 'text' | 'eveningId' | 'saidByMemberId'

const fieldErrors: Record<Field, Record<string, string>> = {
  text: { required: 'Skriv en joke.', max_length: 'Joken må højst være 500 tegn.' },
  eveningId: {
    required: 'Vælg en aften eller et arrangement.',
    not_found: 'Vælg en aften eller et arrangement fra listen.',
    in_future: 'Vælg en aften eller et arrangement, der er holdt.',
  },
  saidByMemberId: { not_found: 'Vælg et medlem fra listen.' },
}

type Props = {
  /** The joke to edit. Left out, the form creates one. */
  id?: string
  /** The evening or event to select for a new joke. Left out, it is the latest held. */
  eveningId?: string
  jokes: Jokes
  overview: Overview
  /** Where to go afterwards. */
  backHref: string
  onChanged: () => void
}

/** In the popup: create a joke, or edit or delete one when `id` is given. */
export function JokeForm({ id, eveningId, jokes, overview, backHref, onChanged }: Props) {
  const [members, setMembers] = useState<Member[] | 'error' | null>(null)

  useEffect(() => {
    let cancelled = false
    getMembers()
      .then((m) => !cancelled && setMembers(m))
      .catch(() => !cancelled && setMembers('error'))
    return () => {
      cancelled = true
    }
  }, [])

  if (overview.status === 'error' || members === 'error' || (id && jokes.status === 'error')) {
    return <h1 className="pong-title">Noget gik galt. Prøv igen.</h1>
  }
  if (overview.status === 'loading' || members === null || (id && jokes.status === 'loading')) return <Waiting />

  const joke = id && jokes.status === 'loaded' ? jokes.jokes.find((j) => j.id === id) : undefined
  if (id && !joke) return <h1 className="pong-title">Joken findes ikke.</h1>

  // Newest first. The joke's own evening is kept, even if it has been moved to a later date.
  const today = todayInDenmark()
  const evenings = overview.evenings.filter((e) => e.date <= today || e.id === joke?.eveningId).reverse()

  return (
    <Fields joke={joke} eveningId={eveningId} evenings={evenings} members={members} backHref={backHref} onChanged={onChanged} />
  )
}

type FieldsProps = {
  joke: Joke | undefined
  eveningId: string | undefined
  evenings: Evening[]
  members: Member[]
  backHref: string
  onChanged: () => void
}

const eveningLabel = (evening: Evening) =>
  `${formatShortDanishDate(evening.date)} ${evening.date.slice(0, 4)} · ${evening.type === 'event' ? evening.name : themeLabel(evening)}`

function Fields({ joke, eveningId: initialEveningId, evenings, members, backHref, onChanged }: FieldsProps) {
  const [text, setText] = useState(joke?.text ?? '')
  const [eveningId, setEveningId] = useState(
    () => evenings.find((e) => e.id === (joke?.eveningId ?? initialEveningId))?.id ?? evenings[0]?.id ?? '',
  )
  const [saidByMemberId, setSaidByMemberId] = useState(joke?.saidBy?.id ?? '')
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  function done() {
    onChanged()
    navigate(backHref, { replace: true })
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    setFormError(null)

    const input = { text, eveningId: eveningId || null, saidByMemberId: saidByMemberId || null }
    try {
      if (joke) await updateJoke(joke.id, input)
      else await createJoke(input)
      done()
    } catch (e) {
      setSaving(false)
      if (e instanceof ApiError && e.status === 404) {
        setFormError('Joken findes ikke længere.')
        return
      }
      const next: Partial<Record<Field, string>> = {}
      if (e instanceof ApiError) {
        for (const field of Object.keys(fieldErrors) as Field[]) {
          const code = e.errors[field]?.[0]
          if (code) next[field] = fieldErrors[field][code] ?? 'Ugyldig værdi.'
        }
      }
      if (Object.keys(next).length > 0) setErrors(next)
      else setFormError('Noget gik galt. Prøv igen.')
    }
  }

  async function handleDelete(id: string) {
    setDeleting(true)
    setFormError(null)
    try {
      await deleteJoke(id)
      done()
    } catch {
      setFormError('Joken kunne ikke slettes. Prøv igen.')
      setDeleting(false)
      setConfirming(false)
    }
  }

  if (joke && confirming) {
    return (
      <ConfirmDelete
        title="Slet joken?"
        subject={`“${joke.text}”`}
        deleting={deleting}
        onDelete={() => handleDelete(joke.id)}
        onCancel={() => setConfirming(false)}
      />
    )
  }

  const fieldProps = (field: Field) => ({
    id: field,
    'aria-invalid': errors[field] !== undefined,
    'aria-describedby': errors[field] ? `${field}-error` : undefined,
  })
  const fieldError = (field: Field) =>
    errors[field] && (
      <p id={`${field}-error`} className="pong-error" role="alert">
        {errors[field]}
      </p>
    )

  return (
    <>
      <DialogHeader section="Minder" title={joke ? 'Rediger joke' : 'Ny joke'} />
      <form onSubmit={handleSubmit} className="pong-form" noValidate>
        <label className="pong-label" htmlFor="text">
          Joke
        </label>
        <textarea
          {...fieldProps('text')}
          className="pong-input joke-input"
          maxLength={500}
          autoCapitalize="sentences"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {fieldError('text')}

        <label className="pong-label" htmlFor="eveningId">
          Aften eller arrangement
        </label>
        <span className="pong-select">
          <select {...fieldProps('eveningId')} className="pong-input" value={eveningId} onChange={(e) => setEveningId(e.target.value)}>
            {evenings.length === 0 && <option value="">Ingen er holdt endnu</option>}
            {evenings.map((evening) => (
              <option key={evening.id} value={evening.id}>
                {eveningLabel(evening)}
              </option>
            ))}
          </select>
          <ChevronIcon />
        </span>
        {fieldError('eveningId')}

        <label className="pong-label" htmlFor="saidByMemberId">
          Sagt af (valgfrit)
        </label>
        <span className="pong-select">
          <select
            {...fieldProps('saidByMemberId')}
            className="pong-input"
            value={saidByMemberId}
            onChange={(e) => setSaidByMemberId(e.target.value)}
          >
            <option value="">Vælg medlem</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
          <ChevronIcon />
        </span>
        {fieldError('saidByMemberId')}

        {formError && (
          <p className="pong-error" role="alert">
            {formError}
          </p>
        )}

        <div className="evening-actions">
          <button type="submit" className="pong-button" disabled={saving}>
            {saving ? 'Gemmer…' : 'Gem'}
          </button>
          <Link className="pong-button pong-button-secondary" href={backHref}>
            Fortryd
          </Link>
          {joke && (
            <button type="button" className="pong-button pong-button-danger" onClick={() => setConfirming(true)} disabled={saving}>
              Slet
            </button>
          )}
        </div>
      </form>
    </>
  )
}

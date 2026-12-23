import { useEffect, useState, type FormEvent } from 'react'
import { ApiError } from '../../api/client'
import { createEvening, updateEvening, type Evening, type EveningInput, type EveningType } from '../../api/evenings'
import { getMembers, type Member } from '../../api/members'
import { ChevronIcon, WarningIcon } from '../../components/icons'
import { Waiting } from '../../components/Waiting'
import { todayInDenmark } from '../../lib/dates'
import { Link, navigate, paths } from '../../lib/router'
import { DialogHeader } from './EveningDialog'
import { membersFor, type Rsvps } from '../rsvps/useRsvps'
import type { Overview } from './useOverview'

type Field = 'date' | 'name' | 'place' | 'hostMemberId' | 'theme' | 'season'

const typeLabels: Record<EveningType, string> = { evening: 'Logeaften', event: 'Arrangement' }

const fieldErrors: Record<Field, Record<string, string>> = {
  date: {
    required: 'Vælg en dato.',
    date_taken: 'Der er allerede en aften eller et arrangement den dato.',
    not_allowed: 'Kun værten kan flytte aftenen til en dato, der er gået.',
  },
  name: { required: 'Skriv et navn.', max_length: 'Navnet må højst være 100 tegn.' },
  place: { max_length: 'Stedet må højst være 100 tegn.' },
  hostMemberId: { required: 'Vælg en vært.', not_found: 'Vælg en vært fra listen.' },
  theme: { max_length: 'Temaet må højst være 100 tegn.', not_allowed: 'Kun værten kan sætte temaet, indtil aftenen er holdt.' },
  season: { required: 'Skriv en sæson.', min: 'Sæsonen skal være 1 eller mere.' },
}

type Props = { id?: string; meId: string; overview: Overview; rsvps: Rsvps; onChanged: () => void }

/** In the popup: create an evening or an event, or edit one when `id` is given. The type is only chosen on create. */
export function EveningForm({ id, meId, overview, rsvps, onChanged }: Props) {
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

  if (overview.status === 'loading' || members === null) return <Waiting />
  if (overview.status === 'error' || members === 'error') {
    return (
      <>
        <h1 className="pong-title">Noget gik galt. Prøv igen.</h1>
      </>
    )
  }

  const evening = id ? overview.evenings.find((e) => e.id === id) : undefined
  if (id && !evening) {
    return <h1 className="pong-title">Aftenen findes ikke.</h1>
  }

  return (
    <Fields
      evening={evening}
      meId={meId}
      members={members}
      evenings={overview.evenings}
      hasAnswers={id !== undefined && (membersFor(rsvps, id)?.some((m) => m.status === 'coming' || m.status === 'not_coming') ?? false)}
      defaultSeason={overview.rotation.nextEveningSeason}
      onChanged={onChanged}
    />
  )
}

type FieldsProps = {
  evening: Evening | undefined
  meId: string
  members: Member[]
  evenings: Evening[]
  /** Someone has answered whether they are coming. */
  hasAnswers: boolean
  defaultSeason: number
  onChanged: () => void
}

function Fields({ evening, meId, members, evenings, hasAnswers, defaultSeason, onChanged }: FieldsProps) {
  const lodgeEvening = evening?.type === 'evening' ? evening : undefined
  const lodgeEvent = evening?.type === 'event' ? evening : undefined
  const [type, setType] = useState<EveningType>(evening?.type ?? 'evening')
  const [date, setDate] = useState(evening?.date ?? '')
  const [name, setName] = useState(lodgeEvent?.name ?? '')
  const [place, setPlace] = useState(lodgeEvent?.place ?? '')
  const [hostMemberId, setHostMemberId] = useState(lodgeEvening?.host.id ?? '')
  const [theme, setTheme] = useState(lodgeEvening?.theme ?? '')
  const [season, setSeason] = useState(String(lodgeEvening?.season ?? defaultSeason))
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Hosting twice in a season is allowed, but worth a warning.
  const seasonNumber = season === '' ? null : Number(season)
  const hostsTwice =
    hostMemberId !== '' &&
    evenings.some((e) => e.type === 'evening' && e.host.id === hostMemberId && e.season === seasonNumber && e.id !== evening?.id)
  const hostName = members.find((m) => m.id === hostMemberId)?.name

  // The theme is the host's secret until the day after the evening. The API enforces this too.
  // A new host of an upcoming evening picks their own theme; the API clears the old one.
  const resetsTheme = lodgeEvening !== undefined && hostMemberId !== lodgeEvening.host.id && lodgeEvening.date >= todayInDenmark()
  const canSetTheme = lodgeEvening
    ? !lodgeEvening.themeHidden && !resetsTheme
    : hostMemberId === meId || (date !== '' && date < todayInDenmark())

  // The API clears the answers, since a yes to one date is not a yes to another.
  const resetsAnswers = hasAnswers && date !== '' && date !== evening?.date

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    setFormError(null)

    const input: EveningInput =
      type === 'event'
        ? { type, date: date || null, name, place }
        : {
            type,
            date: date || null,
            hostMemberId: hostMemberId || null,
            theme: canSetTheme ? theme : null,
            season: seasonNumber,
          }
    try {
      const saved = evening ? await updateEvening(evening.id, input) : await createEvening(input)
      onChanged()
      // A new one is shown in the popup. After an edit the popup closes.
      navigate(evening ? paths.evenings() : paths.evening(saved.id), { replace: true })
    } catch (e) {
      setSaving(false)
      if (!(e instanceof ApiError)) {
        setFormError('Noget gik galt. Prøv igen.')
        return
      }
      if (e.code === 'date_taken') {
        setErrors({ date: fieldErrors.date.date_taken })
        return
      }
      if (e.status === 404) {
        setFormError(type === 'event' ? 'Arrangementet findes ikke længere.' : 'Aftenen findes ikke længere.')
        return
      }
      const next: Partial<Record<Field, string>> = {}
      for (const field of Object.keys(fieldErrors) as Field[]) {
        const code = e.errors[field]?.[0]
        if (code) next[field] = fieldErrors[field][code] ?? 'Ugyldig værdi.'
      }
      if (Object.keys(next).length > 0) setErrors(next)
      else setFormError('Noget gik galt. Prøv igen.')
    }
  }

  const describedBy = (field: Field, extra?: string) =>
    [errors[field] ? `${field}-error` : undefined, extra].filter(Boolean).join(' ') || undefined
  const fieldError = (field: Field) =>
    errors[field] && (
      <p id={`${field}-error`} className="pong-error" role="alert">
        {errors[field]}
      </p>
    )

  return (
    <>
      <DialogHeader section="Aftener" title={!evening ? 'Ny aften' : type === 'event' ? 'Rediger arrangement' : 'Rediger aften'} />
      <form onSubmit={handleSubmit} className="pong-form" noValidate>
        {!evening && (
          <fieldset className="type-choice">
            <legend className="visually-hidden">Type</legend>
            {(Object.keys(typeLabels) as EveningType[]).map((option) => (
              <label key={option} className="type-choice-option">
                <input
                  type="radio"
                  name="type"
                  className="visually-hidden"
                  checked={type === option}
                  onChange={() => {
                    setType(option)
                    setErrors({})
                    setFormError(null)
                  }}
                />
                {typeLabels[option]}
              </label>
            ))}
          </fieldset>
        )}

        {type === 'event' && (
          <>
            <label className="pong-label" htmlFor="name">
              Navn
            </label>
            <input
              id="name"
              className="pong-input"
              maxLength={100}
              autoCapitalize="sentences"
              placeholder="F.eks. Julefrokost"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={errors.name !== undefined}
              aria-describedby={describedBy('name')}
            />
            {fieldError('name')}
          </>
        )}

        <label className="pong-label" htmlFor="date">
          Dato
        </label>
        <input
          id="date"
          type="date"
          className="pong-input"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          aria-invalid={errors.date !== undefined}
          aria-describedby={describedBy('date', resetsAnswers ? 'date-warning' : undefined)}
        />
        {fieldError('date')}
        {resetsAnswers && (
          <p id="date-warning" className="pong-warning">
            <WarningIcon /> Svarene nulstilles, når datoen ændres.
          </p>
        )}

        {type === 'event' ? (
          <>
            <label className="pong-label" htmlFor="place">
              Sted (valgfrit)
            </label>
            <input
              id="place"
              className="pong-input"
              maxLength={100}
              autoCapitalize="sentences"
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              aria-invalid={errors.place !== undefined}
              aria-describedby={describedBy('place')}
            />
            {fieldError('place')}
          </>
        ) : (
          <>
            <label className="pong-label" htmlFor="host">
              Vært
            </label>
            <span className="pong-select">
              <select
                id="host"
                className="pong-input"
                value={hostMemberId}
                onChange={(e) => setHostMemberId(e.target.value)}
                aria-invalid={errors.hostMemberId !== undefined}
                aria-describedby={describedBy('hostMemberId', hostsTwice ? 'host-warning' : undefined)}
              >
                <option value="">Vælg vært</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
              <ChevronIcon />
            </span>
            {fieldError('hostMemberId')}
            {hostsTwice && (
              <p id="host-warning" className="pong-warning">
                <WarningIcon /> {hostName} er allerede vært i sæson {seasonNumber}.
              </p>
            )}

            <label className="pong-label" htmlFor="season">
              Sæson
            </label>
            <input
              id="season"
              type="number"
              inputMode="numeric"
              min={1}
              className="pong-input"
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              aria-invalid={errors.season !== undefined}
              aria-describedby={describedBy('season')}
            />
            {fieldError('season')}

            {canSetTheme ? (
              <>
                <label className="pong-label" htmlFor="theme">
                  Tema
                </label>
                <input
                  id="theme"
                  className="pong-input"
                  maxLength={100}
                  autoCapitalize="sentences"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  aria-invalid={errors.theme !== undefined}
                  aria-describedby={describedBy('theme')}
                />
              </>
            ) : (
              <p className="dialog-note">
                {resetsTheme
                  ? 'Temaet nulstilles, så den nye vært kan vælge sit eget.'
                  : 'Temaet er hemmeligt, indtil aftenen er holdt.'}
              </p>
            )}
            {fieldError('theme')}
          </>
        )}

        {formError && (
          <p className="pong-error" role="alert">
            {formError}
          </p>
        )}

        <div className="evening-actions">
          <button type="submit" className="pong-button" disabled={saving}>
            {saving ? 'Gemmer…' : 'Gem'}
          </button>
          <Link className="pong-button pong-button-secondary" href={paths.evenings()}>
            Fortryd
          </Link>
        </div>
      </form>
    </>
  )
}

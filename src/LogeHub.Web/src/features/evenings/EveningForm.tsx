import { useEffect, useState, type FormEvent } from 'react'
import { ApiError } from '../../api/client'
import { createEvening, getEvening, updateEvening, type EveningInput } from '../../api/evenings'
import { getMembers, type Member } from '../../api/members'
import { Link, navigate, paths } from '../../lib/router'

type Field = 'date' | 'hostMemberId' | 'theme'

const fieldErrors: Record<Field, Record<string, string>> = {
  date: { required: 'Vælg en dato.', date_taken: 'Der er allerede en aften den dato.' },
  hostMemberId: { required: 'Vælg en vært.', not_found: 'Vælg en vært fra listen.' },
  theme: { required: 'Skriv et tema.', max_length: 'Temaet må højst være 100 tegn.' },
}

const EVENING_NOT_FOUND = Symbol('evening not found')

type Load = { status: 'loading' } | { status: 'not-found' } | { status: 'error' } | { status: 'ready' }

/** Create an evening, or edit one when `id` is given. */
export function EveningForm({ id }: { id?: string }) {
  const [load, setLoad] = useState<Load>({ status: 'loading' })
  const [members, setMembers] = useState<Member[]>([])
  const [date, setDate] = useState('')
  const [hostMemberId, setHostMemberId] = useState('')
  const [theme, setTheme] = useState('')
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    // Only the evening itself can be "not found"; a 404 from the members list is an error.
    const evening = id
      ? getEvening(id).catch((e) => {
          throw e instanceof ApiError && e.status === 404 ? EVENING_NOT_FOUND : e
        })
      : Promise.resolve(null)
    Promise.all([getMembers(), evening])
      .then(([members, evening]) => {
        if (cancelled) return
        setMembers(members)
        if (evening) {
          setDate(evening.date)
          setHostMemberId(evening.host.id)
          setTheme(evening.theme)
        }
        setLoad({ status: 'ready' })
      })
      .catch((e) => {
        if (cancelled) return
        setLoad({ status: e === EVENING_NOT_FOUND ? 'not-found' : 'error' })
      })
    return () => {
      cancelled = true
    }
  }, [id])

  const cancelHref = id ? paths.evening(id) : paths.evenings()
  const title = id ? 'Rediger aften' : 'Ny aften'

  if (load.status === 'loading') return <p className="pong-lead">Henter…</p>
  if (load.status !== 'ready') {
    return (
      <>
        <Link className="pong-link" href={paths.evenings()}>
          ← Alle aftener
        </Link>
        <h1 className="pong-title">{load.status === 'not-found' ? 'Aftenen findes ikke.' : 'Noget gik galt. Prøv igen.'}</h1>
      </>
    )
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    setFormError(null)

    const input: EveningInput = { date: date || null, hostMemberId: hostMemberId || null, theme }
    try {
      const saved = id ? await updateEvening(id, input) : await createEvening(input)
      navigate(paths.evening(saved.id), { replace: true })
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
        setFormError('Aftenen findes ikke længere.')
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

  const describedBy = (field: Field) => (errors[field] ? `${field}-error` : undefined)
  const fieldError = (field: Field) =>
    errors[field] && (
      <p id={`${field}-error`} className="pong-error" role="alert">
        {errors[field]}
      </p>
    )

  return (
    <>
      <h1 className="pong-title">{title}</h1>
      <form onSubmit={handleSubmit} className="pong-form" noValidate>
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
          aria-describedby={describedBy('date')}
        />
        {fieldError('date')}

        <label className="pong-label" htmlFor="host">
          Vært
        </label>
        <select
          id="host"
          className="pong-input"
          value={hostMemberId}
          onChange={(e) => setHostMemberId(e.target.value)}
          aria-invalid={errors.hostMemberId !== undefined}
          aria-describedby={describedBy('hostMemberId')}
        >
          <option value="">Vælg vært</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </select>
        {fieldError('hostMemberId')}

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
        {fieldError('theme')}

        {formError && (
          <p className="pong-error" role="alert">
            {formError}
          </p>
        )}

        <div className="evening-actions">
          <button type="submit" className="pong-button" disabled={saving}>
            {saving ? 'Gemmer…' : 'Gem'}
          </button>
          <Link className="pong-link" href={cancelHref}>
            Fortryd
          </Link>
        </div>
      </form>
    </>
  )
}

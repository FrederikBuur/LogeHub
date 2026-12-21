import { useState, type FormEvent } from 'react'
import { ApiError } from '../../api/client'
import { setName, type Me } from '../../api/me'
import { BeerTable } from './BeerTable'

const nameErrors: Record<string, string> = {
  required: 'Skriv dit fulde navn.',
  max_length: 'Navnet må højst være 100 tegn.',
}

/** Shown on first sign-in, until the member has entered their full name. */
export function NamePage({ onSaved, onSignOut }: { onSaved: (me: Me) => void; onSignOut: () => void }) {
  const [name, setNameValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError(null)

    try {
      onSaved(await setName(name))
    } catch (e) {
      const code = e instanceof ApiError ? e.errors.name?.[0] : undefined
      setError((code && nameErrors[code]) ?? 'Noget gik galt. Prøv igen.')
      setSaving(false)
    }
  }

  return (
    <BeerTable
      onSignOut={onSignOut}
      nearEnd={
        <>
          <h1 className="pong-title">Hvad hedder du?</h1>
          <p className="pong-lead">Fire af os hedder Frederik, så skriv dit fulde navn.</p>
          <form onSubmit={handleSubmit} className="pong-form" noValidate>
            <label className="pong-label" htmlFor="name">
              Fulde navn
            </label>
            <input
              id="name"
              className="pong-input"
              autoComplete="name"
              autoCapitalize="words"
              enterKeyHint="done"
              autoFocus
              maxLength={100}
              value={name}
              onChange={(e) => setNameValue(e.target.value)}
              aria-invalid={error !== null}
              aria-describedby={error ? 'name-error' : undefined}
            />
            {error && (
              <p id="name-error" className="pong-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="pong-button" disabled={saving}>
              {saving ? 'Gemmer…' : 'Gem'}
            </button>
          </form>
        </>
      }
    />
  )
}

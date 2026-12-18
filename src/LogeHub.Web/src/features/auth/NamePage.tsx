import { useState, type FormEvent } from 'react'
import { ApiError } from '../../api/client'
import { setName, type Me } from '../../api/me'

const nameErrors: Record<string, string> = {
  required: 'Skriv dit fulde navn.',
  max_length: 'Navnet må højst være 100 tegn.',
}

/** Shown on first sign-in, until the member has entered their full name. */
export function NamePage({ onSaved }: { onSaved: (me: Me) => void }) {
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
    <main className="page">
      <h1>Hvad hedder du?</h1>
      <form onSubmit={handleSubmit} className="form" noValidate>
        <label htmlFor="name">Fulde navn</label>
        <input
          id="name"
          autoComplete="name"
          maxLength={100}
          value={name}
          onChange={(e) => setNameValue(e.target.value)}
          aria-invalid={error !== null}
          aria-describedby={error ? 'name-error' : undefined}
        />
        {error && (
          <p id="name-error" className="error">
            {error}
          </p>
        )}
        <button type="submit" disabled={saving}>
          Gem
        </button>
      </form>
    </main>
  )
}

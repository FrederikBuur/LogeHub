import { useState, type FormEvent } from 'react'
import { ApiError } from '../../api/client'
import { setName, type Me } from '../../api/me'

const nameErrors: Record<string, string> = {
  required: 'Skriv dit navn.',
  max_length: 'Navnet må højst være 100 tegn.',
}

/** The heading, hint and form for the member's name: on first sign-in, and in the popup that changes it later. */
export function NameForm({ title, initialName = '', onSaved }: { title: string; initialName?: string; onSaved: (me: Me) => void }) {
  const [name, setNameValue] = useState(initialName)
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
    <>
      <h1 className="pong-title">{title}</h1>
      <p className="pong-lead">Fire af os hedder Frederik, så skriv et navn, vi kan kende dig på.</p>
      <form onSubmit={handleSubmit} className="pong-form" noValidate>
        <label className="pong-label" htmlFor="name">
          Navn
        </label>
        <input
          id="name"
          className="pong-input"
          autoComplete="nickname"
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
  )
}

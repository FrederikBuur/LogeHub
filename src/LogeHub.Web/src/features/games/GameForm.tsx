import { useState, type FormEvent } from 'react'
import { ApiError } from '../../api/client'
import { createGame, updateGame, type Game } from '../../api/games'
import { FieldError, fieldErrorsFrom, type FieldErrors } from '../../components/FieldError'
import { Waiting } from '../../components/Waiting'
import { Link, navigate, paths } from '../../lib/router'
import { DialogHeader } from '../evenings/EveningDialog'
import { useGame } from './useGames'

type Field = 'name' | 'players' | 'rules'

const fieldErrors: Record<Field, Record<string, string>> = {
  name: {
    required: 'Skriv et navn.',
    max_length: 'Navnet må højst være 60 tegn.',
    name_taken: 'Der findes allerede et spil med det navn.',
  },
  players: { max_length: 'Antal spillere må højst være 30 tegn.' },
  rules: { required: 'Skriv reglerne.', max_length: 'Reglerne må højst være 10.000 tegn.' },
}

/** In the popup: edit a game. The rules are fetched first, since the list leaves them out. */
export function EditGameForm({ id, onChanged }: { id: string; onChanged: () => void }) {
  const state = useGame(id)
  if (state.status === 'loading') return <Waiting />
  if (state.status !== 'loaded') {
    return <h1 className="pong-title">{state.status === 'error' ? 'Noget gik galt. Prøv igen.' : 'Spillet findes ikke.'}</h1>
  }
  return <GameForm game={state.game} onChanged={onChanged} />
}

/** In the popup: create a game, or edit one when `game` is given. */
export function GameForm({ game, onChanged }: { game?: Game; onChanged: () => void }) {
  const [name, setName] = useState(game?.name ?? '')
  const [players, setPlayers] = useState(game?.players ?? '')
  const [rules, setRules] = useState(game?.rules ?? '')
  const [errors, setErrors] = useState<FieldErrors<Field>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    setFormError(null)

    const input = { name, players, rules }
    try {
      if (game) await updateGame(game.id, input)
      else await createGame(input)
      onChanged()
      // Back to the list, which shows the change; the popup closes.
      navigate(paths.games(), { replace: true })
    } catch (e) {
      setSaving(false)
      if (!(e instanceof ApiError)) {
        setFormError('Noget gik galt. Prøv igen.')
        return
      }
      if (e.code === 'name_taken') {
        setErrors({ name: fieldErrors.name.name_taken })
        return
      }
      if (e.status === 404) {
        setFormError('Spillet findes ikke længere.')
        return
      }
      const next = fieldErrorsFrom(e, fieldErrors)
      if (Object.keys(next).length > 0) setErrors(next)
      else setFormError('Noget gik galt. Prøv igen.')
    }
  }

  const fieldProps = (field: Field) => ({
    id: field,
    'aria-invalid': errors[field] !== undefined,
    'aria-describedby': errors[field] ? `${field}-error` : undefined,
  })

  return (
    <>
      <DialogHeader section="Spilleregler" title={game ? 'Rediger regler' : 'Nye regler'} />
      <form onSubmit={handleSubmit} className="pong-form" noValidate>
        <label className="pong-label" htmlFor="name">
          Navn
        </label>
        <input
          {...fieldProps('name')}
          className="pong-input"
          maxLength={60}
          autoCapitalize="sentences"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <FieldError field="name" errors={errors} />

        <label className="pong-label" htmlFor="players">
          Antal spillere
        </label>
        <input
          {...fieldProps('players')}
          className="pong-input"
          maxLength={30}
          placeholder="F.eks. 2-6"
          value={players}
          onChange={(e) => setPlayers(e.target.value)}
        />
        <FieldError field="players" errors={errors} />

        <label className="pong-label" htmlFor="rules">
          Regler
        </label>
        <textarea
          {...fieldProps('rules')}
          className="pong-input game-rules-input"
          maxLength={10000}
          autoCapitalize="sentences"
          value={rules}
          onChange={(e) => setRules(e.target.value)}
        />
        <FieldError field="rules" errors={errors} />

        {formError && (
          <p className="pong-error" role="alert">
            {formError}
          </p>
        )}

        <div className="evening-actions">
          <button type="submit" className="pong-button" disabled={saving}>
            {saving ? 'Gemmer…' : 'Gem'}
          </button>
          <Link className="pong-button pong-button-secondary" href={paths.games()}>
            Fortryd
          </Link>
        </div>
      </form>
    </>
  )
}

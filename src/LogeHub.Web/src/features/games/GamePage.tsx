import { useState } from 'react'
import { deleteGame } from '../../api/games'
import { Waiting } from '../../components/Waiting'
import { formatDanishDay } from '../../lib/dates'
import { Link, navigate, paths } from '../../lib/router'
import { useGame } from './useGames'

/** One game's rules in the popup, with edit and delete. */
export function GamePage({ id, onChanged }: { id: string; onChanged: () => void }) {
  const state = useGame(id)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  if (state.status === 'loading') return <Waiting text="Henter reglerne…" />
  if (state.status !== 'loaded') {
    return <h1 className="pong-title">{state.status === 'error' ? 'Spillet kunne ikke hentes.' : 'Spillet findes ikke.'}</h1>
  }
  const { game } = state

  async function handleDelete() {
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteGame(id)
      onChanged()
      navigate(paths.games(), { replace: true })
    } catch {
      setDeleteError('Spillet kunne ikke slettes. Prøv igen.')
      setDeleting(false)
      setConfirming(false)
    }
  }

  return (
    <>
      <h1 className="pong-title evening-theme">{game.name}</h1>
      {game.players && <p className="evening-kicker">{game.players} spillere</p>}
      <div className="game-rules">{game.rules}</div>
      <p className="game-updated">
        Sidst rettet {formatDanishDay(game.updatedAt)} af {game.updatedBy.name}
      </p>

      {confirming ? (
        <div className="evening-confirm" role="group" aria-labelledby="confirm-delete">
          <p id="confirm-delete" className="evening-confirm-text">
            Slet spillet?
          </p>
          <div className="evening-actions">
            <button type="button" className="pong-button pong-button-danger" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Sletter…' : 'Ja, slet'}
            </button>
            <button type="button" className="pong-link" onClick={() => setConfirming(false)} disabled={deleting} autoFocus>
              Fortryd
            </button>
          </div>
        </div>
      ) : (
        <div className="evening-actions">
          <Link className="pong-button" href={paths.editGame(game.id)}>
            Rediger
          </Link>
          <button type="button" className="pong-link" onClick={() => setConfirming(true)}>
            Slet
          </button>
        </div>
      )}
      {deleteError && (
        <p className="pong-error" role="alert">
          {deleteError}
        </p>
      )}
    </>
  )
}

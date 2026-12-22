import { useState } from 'react'
import { deleteGame } from '../../api/games'
import { Waiting } from '../../components/Waiting'
import { formatDanishDay } from '../../lib/dates'
import { Link, navigate, paths } from '../../lib/router'
import { ConfirmDelete, DialogHeader } from '../evenings/EveningDialog'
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

  if (confirming) {
    return (
      <ConfirmDelete
        title="Slet spillet?"
        subject={game.name}
        deleting={deleting}
        onDelete={handleDelete}
        onCancel={() => setConfirming(false)}
      />
    )
  }

  return (
    <>
      <DialogHeader section="Spilleregler" title={game.name} />
      {game.players && <p className="dialog-lead">{game.players} spillere</p>}
      <div className="game-rules">{game.rules}</div>
      <hr className="dialog-line" />
      <p className="dialog-note">
        Sidst rettet {formatDanishDay(game.updatedAt)} af {game.updatedBy.name}
      </p>
      <div className="evening-actions">
        <Link className="pong-button" href={paths.editGame(game.id)}>
          Rediger
        </Link>
        <button type="button" className="pong-button pong-button-danger" onClick={() => setConfirming(true)}>
          Slet
        </button>
      </div>
      {deleteError && (
        <p className="pong-error" role="alert">
          {deleteError}
        </p>
      )}
    </>
  )
}

import type { Photo } from '../../api/photos'
import { CrossIcon } from '../../components/icons'
import { useModal } from '../../lib/useModal'

/**
 * Shows one photo large in a modal dialog. It gets a copy of the photo when opened, so it keeps
 * showing that photo while the mosaic behind it changes. Closes with the cross, Escape or a click outside the photo.
 * With `onDelete` it also has "Slet", which the caller confirms.
 */
export function PhotoDialog({ photo, onClose, onDelete }: { photo: Photo; onClose: () => void; onDelete?: () => void }) {
  const modal = useModal(onClose)

  return (
    <dialog {...modal} className="photo-dialog">
      <img src={photo.url} alt="" />
      <button type="button" className="photo-dialog-close" onClick={onClose} aria-label="Luk">
        <CrossIcon />
      </button>
      {onDelete && (
        <button type="button" className="pong-button pong-button-danger photo-dialog-delete" onClick={onDelete}>
          Slet
        </button>
      )}
    </dialog>
  )
}

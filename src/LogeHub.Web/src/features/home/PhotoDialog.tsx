import { useEffect, useRef } from 'react'
import type { Photo } from '../../api/photos'
import { CrossIcon } from '../../components/icons'

/**
 * Shows one photo large in a modal dialog. It gets a copy of the photo when opened, so it keeps
 * showing that photo while the mosaic behind it changes. Closes with the cross, Escape or a click outside the photo.
 * With `onDelete` it also has "Slet", which the caller confirms.
 */
export function PhotoDialog({ photo, onClose, onDelete }: { photo: Photo; onClose: () => void; onDelete?: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)

  // No close() on unmount: removing the element is enough. In StrictMode's double-run, close() would
  // fire a close event that shuts the popup right after it opens.
  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="photo-dialog"
      onClose={onClose}
      // A click on the backdrop lands on the dialog element itself.
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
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

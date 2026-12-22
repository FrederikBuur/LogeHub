import { useEffect, useRef, type ReactNode } from 'react'
import { CrossIcon } from '../../components/icons'

/** A popup, e.g. for one evening. Closes with the cross, Escape or a click outside it, like the photo popup. */
export function EveningDialog({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)

  // No close() on unmount: removing the element is enough (see PhotoDialog).
  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="evening-dialog"
      aria-label={label}
      onClose={onClose}
      // A click on the backdrop lands on the dialog element itself; the body fills the rest.
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="evening-dialog-body">
        <button type="button" className="evening-dialog-close" onClick={onClose} aria-label="Luk">
          <CrossIcon />
        </button>
        {children}
      </div>
    </dialog>
  )
}

/** The top of a popup: the part of the site it belongs to, and its heading, above a line. */
export function DialogHeader({ section, title }: { section?: 'Aftener' | 'Spil' | 'Spilleregler' | 'Meyer' | 'Minder'; title: string }) {
  return (
    <header className="dialog-header">
      {section && <p className="dialog-section">{section}</p>}
      <h1 className="pong-title">{title}</h1>
    </header>
  )
}

type ConfirmDeleteProps = {
  /** E.g. "Slet aftenen?". */
  title: string
  /** What is about to be deleted. */
  subject: string
  deleting: boolean
  onDelete: () => void
  onCancel: () => void
}

/** Takes over the whole popup until the member has answered. */
export function ConfirmDelete({ title, subject, deleting, onDelete, onCancel }: ConfirmDeleteProps) {
  return (
    <div className="dialog-confirm" role="group" aria-labelledby="confirm-delete">
      <h1 id="confirm-delete" className="pong-title">
        {title}
      </h1>
      <p className="dialog-note">{subject}</p>
      <div className="evening-actions">
        <button type="button" className="pong-button pong-button-danger" onClick={onDelete} disabled={deleting}>
          {deleting ? 'Sletter…' : 'Ja, slet'}
        </button>
        <button type="button" className="pong-button pong-button-secondary" onClick={onCancel} disabled={deleting} autoFocus>
          Fortryd
        </button>
      </div>
    </div>
  )
}

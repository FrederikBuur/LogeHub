import { useEffect, useRef, type ReactNode } from 'react'

/** A popup, e.g. for one evening. Closes with "Luk", Escape or a click outside it, like the photo popup. */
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
        <button type="button" className="pong-link evening-dialog-close" onClick={onClose}>
          Luk
        </button>
        {children}
      </div>
    </dialog>
  )
}

import { useEffect, useRef, type FormEvent, type MouseEvent, type PointerEvent } from 'react'

/**
 * Props for a `<dialog>` that is open for as long as it is rendered. Closes with Escape or a press outside it.
 * Once something is typed in its form, a press outside no longer closes it, so the text is not lost by accident.
 */
export function useModal(onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null)
  const pressedOutside = useRef(false)
  const typed = useRef(false)

  // No close() on unmount: removing the element is enough. In StrictMode's double-run, close() would
  // fire a close event that shuts the popup right after it opens.
  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal()
  }, [])

  return {
    ref,
    onClose,
    onInput: (_event: FormEvent) => {
      typed.current = true
    },
    // Presses on the backdrop land on the dialog element itself; its content fills the rest.
    // The press must also start there: selecting text and letting go outside is not a press outside.
    onPointerDown: (event: PointerEvent) => {
      pressedOutside.current = event.target === event.currentTarget
    },
    onClick: (event: MouseEvent) => {
      if (event.target !== event.currentTarget || !pressedOutside.current) return
      if (typed.current && ref.current?.querySelector('form')) return
      onClose()
    },
  }
}

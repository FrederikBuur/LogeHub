import { useEffect, useRef, useState } from 'react'
import { ChevronIcon, ProfileIcon, SignOutIcon } from './icons'

type Props = {
  name: string
  onOpenProfile: () => void
  onSignOut: () => void
}

/** The signed-in member's name in the header, which opens a small menu. Closes with Escape or a press outside it. */
export function UserMenu({ name, onOpenProfile, onSignOut }: Props) {
  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    function closeOutside(event: Event) {
      if (!menu.current?.contains(event.target as Node)) setOpen(false)
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  function openProfile() {
    setOpen(false)
    // The popup gives focus back to the name when it closes.
    button.current?.focus()
    onOpenProfile()
  }

  return (
    <div className="user-menu" ref={menu}>
      <button
        type="button"
        ref={button}
        className="user-menu-button"
        aria-expanded={open}
        aria-controls="user-menu-list"
        onClick={() => setOpen(!open)}
      >
        <span className="user-menu-name">{name}</span>
        <ChevronIcon />
      </button>
      <ul id="user-menu-list" className="user-menu-list" hidden={!open}>
        <li>
          <button type="button" onClick={openProfile}>
            <ProfileIcon /> Profilindstillinger
          </button>
        </li>
        <li>
          <button type="button" onClick={onSignOut}>
            <SignOutIcon /> Log ud
          </button>
        </li>
      </ul>
    </div>
  )
}

import { Link, paths } from '../lib/router'
import { SignOutIcon } from './icons'
import './site-header.css'

type Props = {
  /** The signed-in member's name, once they have entered it. */
  name?: string | null
  /** Opens the popup for changing the name. */
  onChangeName?: () => void
  /** Shown when someone is signed in. */
  onSignOut?: () => void
}

/**
 * The header on every page, fixed at the top while the page scrolls.
 * Signed out it only shows the logo; signed in it adds "Log ud", and the name once it is entered,
 * which is a button for changing it.
 */
export function SiteHeader({ name, onChangeName, onSignOut }: Props) {
  return (
    <header className="site-header">
      <Link className="site-logo" href={paths.evenings()}>
        Logen
      </Link>
      {onSignOut && (
        <div className="site-user">
          {name && (
            <button type="button" className="site-user-name" onClick={onChangeName} aria-label={`${name}, skift navn`}>
              {name}
            </button>
          )}
          <button type="button" className="site-sign-out" onClick={onSignOut}>
            <SignOutIcon /> Log ud
          </button>
        </div>
      )}
    </header>
  )
}

import { Link, paths } from '../lib/router'
import './site-header.css'

type Props = {
  /** The signed-in member's full name, once they have entered it. */
  name?: string | null
  /** Shown when someone is signed in. */
  onSignOut?: () => void
}

/**
 * The header on every page, fixed at the top while the page scrolls.
 * Signed out it only shows the logo; signed in it adds "Log ud", and the full name once it is entered.
 */
export function SiteHeader({ name, onSignOut }: Props) {
  return (
    <header className="site-header">
      <Link className="site-logo" href={paths.evenings()}>
        Logen
      </Link>
      {onSignOut && (
        <div className="site-user">
          {name && <span className="site-user-name">{name}</span>}
          <button type="button" className="site-sign-out" onClick={onSignOut}>
            Log ud
          </button>
        </div>
      )}
    </header>
  )
}

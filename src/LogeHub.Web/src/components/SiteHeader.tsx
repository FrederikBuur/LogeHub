import { Link, paths } from '../lib/router'
import { SignOutIcon } from './icons'
import './site-header.css'
import { UserMenu } from './UserMenu'

type Props = {
  /** The signed-in member, once they have entered their name. */
  user?: { name: string; onOpenProfile: () => void }
  /** Shown when someone is signed in. */
  onSignOut?: () => void
}

/**
 * The header on every page, fixed at the top while the page scrolls.
 * Signed out it only shows the logo. Signed in it adds the member's name, which opens a menu with the
 * profile settings and "Log ud"; until the name is entered, "Log ud" is there on its own.
 */
export function SiteHeader({ user, onSignOut }: Props) {
  return (
    <header className="site-header">
      <Link className="site-logo" href={paths.evenings()}>
        Logen
      </Link>
      {onSignOut &&
        (user ? (
          <UserMenu {...user} onSignOut={onSignOut} />
        ) : (
          <button type="button" className="site-sign-out" onClick={onSignOut}>
            <SignOutIcon /> Log ud
          </button>
        ))}
    </header>
  )
}

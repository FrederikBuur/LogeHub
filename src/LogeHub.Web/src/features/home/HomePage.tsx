import type { Me } from '../../api/me'
import './landing.css'
import { PongTable } from './PongTable'

/** Temporary landing page until Evenings takes over the home page. See docs/features/landing-page.md. */
export function HomePage({ me, onSignOut }: { me: Me; onSignOut: () => void }) {
  return (
    <main className="pong-floor">
      <PongTable
        nearEnd={
          <>
            <h1 className="pong-title">Det der sker i Logen, bliver i Logen</h1>
            <p className="pong-greeting">
              …undtagen billederne. Hej {me.name}! Siden er under opbygning, så kig imens på dem her.
            </p>
            <button type="button" className="pong-sign-out" onClick={onSignOut}>
              Log ud
            </button>
          </>
        }
      />
    </main>
  )
}

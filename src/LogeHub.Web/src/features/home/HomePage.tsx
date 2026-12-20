import type { Me } from '../../api/me'
import { PhotoMosaic } from './PhotoMosaic'

/** Temporary landing page until Evenings takes over the home page. See docs/features/landing-page.md. */
export function HomePage({ me, onSignOut }: { me: Me; onSignOut: () => void }) {
  return (
    <main className="page page-wide">
      <header className="landing-header">
        <div>
          <h1>Logen er under opbygning 🚧</h1>
          <p className="landing-intro">
            Hej {me.name}! Her kommer snart aftener, temaer og alt det andet. Indtil da: billeder.
          </p>
        </div>
        <button type="button" onClick={onSignOut}>
          Log ud
        </button>
      </header>
      <PhotoMosaic />
    </main>
  )
}

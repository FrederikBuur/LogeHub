import type { Me } from '../../api/me'
import './home.css'
import { PhotoTable } from './PhotoTable'

/** Temporary home page until Evenings takes it over. See docs/features/home-page.md. */
export function HomePage({ me, onSignOut }: { me: Me; onSignOut: () => void }) {
  return (
    <PhotoTable
      nearEnd={
        <>
          <h1 className="pong-title">Det der sker i Logen, bliver i Logen</h1>
          <p className="pong-lead">
            …undtagen billederne. Hej {me.name}! Siden er under opbygning, så kig imens på dem her.
          </p>
          <button type="button" className="pong-button" onClick={onSignOut}>
            Log ud
          </button>
        </>
      }
    />
  )
}

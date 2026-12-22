import type { Me } from '../../api/me'
import { BeerTable } from './BeerTable'
import { NameForm } from './NameForm'

/** Shown on first sign-in, until the member has entered their name. */
export function NamePage({ onSaved, onSignOut }: { onSaved: (me: Me) => void; onSignOut: () => void }) {
  return (
    <BeerTable
      onSignOut={onSignOut}
      nearEnd={
        <>
          <h1 className="pong-title">Hvad hedder du?</h1>
          <NameForm onSaved={onSaved} />
        </>
      }
    />
  )
}

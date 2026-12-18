import type { Me } from '../../api/me'

/** Placeholder until Evenings replaces it. */
export function HomePage({ me, onSignOut }: { me: Me; onSignOut: () => void }) {
  return (
    <main className="page">
      <h1>Hej {me.name}</h1>
      <button type="button" onClick={onSignOut}>
        Log ud
      </button>
    </main>
  )
}

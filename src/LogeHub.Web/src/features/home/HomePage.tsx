import type { ReactNode } from 'react'
import type { Me } from '../../api/me'
import { EveningDialog } from '../evenings/EveningDialog'
import { EveningForm } from '../evenings/EveningForm'
import { EveningLists } from '../evenings/EveningLists'
import { EveningPage } from '../evenings/EveningPage'
import '../evenings/evenings.css'
import { TableOverview } from '../evenings/TableOverview'
import { useOverview } from '../evenings/useOverview'
import { Link, navigate, paths, useRoute } from '../../lib/router'
import './home.css'
import { PhotoTable } from './PhotoTable'

/**
 * The signed-in page: a header, the beer pong table with photos and the overview, and a board below
 * with the evening lists. Evenings open, are created and are edited in a popup.
 * The header and table stay mounted between pages. See docs/features/evenings.md.
 */
export function HomePage({ me, onSignOut }: { me: Me; onSignOut: () => void }) {
  const route = useRoute()
  const { overview, reload } = useOverview()

  let board
  switch (route.page) {
    case 'not-found':
      board = (
        <>
          <h1 className="pong-title">Siden findes ikke.</h1>
          <Link className="pong-link" href={paths.evenings()}>
            ← Alle aftener
          </Link>
        </>
      )
      break
    default:
      board = <EveningLists overview={overview} />
  }

  let dialog: { key: string; content: ReactNode } | null = null
  if (route.page === 'new-evening') {
    dialog = { key: 'new', content: <EveningForm meId={me.id} overview={overview} onChanged={reload} /> }
  } else if (route.page === 'evening' || route.page === 'edit-evening') {
    dialog = {
      key: route.id,
      content:
        route.page === 'edit-evening' ? (
          <EveningForm key="edit" id={route.id} meId={me.id} overview={overview} onChanged={reload} />
        ) : (
          <EveningPage key="view" id={route.id} overview={overview} onChanged={reload} />
        ),
    }
  }

  return (
    <PhotoTable
      header={
        <header className="site-header">
          <Link className="site-logo" href={paths.evenings()}>
            Logen
          </Link>
          <div className="site-user">
            <span className="site-user-name">{me.name}</span>
            <button type="button" className="site-sign-out" onClick={onSignOut}>
              Log ud
            </button>
          </div>
        </header>
      }
      nearEnd={<TableOverview overview={overview} />}
      below={
        <section className="pong-board" aria-label="Aftener">
          {board}
          {dialog && (
            <EveningDialog key={dialog.key} label="Aften" onClose={() => navigate(paths.evenings())}>
              {dialog.content}
            </EveningDialog>
          )}
        </section>
      }
    />
  )
}

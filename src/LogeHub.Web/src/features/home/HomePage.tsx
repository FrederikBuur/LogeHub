import { useEffect, useRef } from 'react'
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
 * with the evening lists or the new-evening form. An evening opens in a popup, and is edited there.
 * The header and table stay mounted between pages. See docs/features/evenings.md.
 */
export function HomePage({ me, onSignOut }: { me: Me; onSignOut: () => void }) {
  const route = useRoute()
  const { overview, reload } = useOverview()

  // Bring the board into view when the new-evening form opens.
  const boardRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (route.page !== 'new-evening') return
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    boardRef.current?.scrollIntoView({ behavior, block: 'start' })
  }, [route.page])

  let board
  switch (route.page) {
    case 'new-evening':
      board = <EveningForm key="new" overview={overview} onChanged={reload} />
      break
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

  const dialogId = route.page === 'evening' || route.page === 'edit-evening' ? route.id : null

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
        <section className="pong-board" ref={boardRef} aria-label="Aftener">
          {board}
          {dialogId && (
            <EveningDialog key={dialogId} label="Aften" onClose={() => navigate(paths.evenings())}>
              {route.page === 'edit-evening' ? (
                <EveningForm key="edit" id={dialogId} overview={overview} onChanged={reload} />
              ) : (
                <EveningPage key="view" id={dialogId} overview={overview} onChanged={reload} />
              )}
            </EveningDialog>
          )}
        </section>
      }
    />
  )
}

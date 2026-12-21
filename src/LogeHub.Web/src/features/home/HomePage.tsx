import { useEffect, useRef } from 'react'
import type { Me } from '../../api/me'
import { EveningForm } from '../evenings/EveningForm'
import { EveningLists } from '../evenings/EveningLists'
import { EveningPage } from '../evenings/EveningPage'
import '../evenings/evenings.css'
import { TableOverview } from '../evenings/TableOverview'
import { useOverview, type Overview } from '../evenings/useOverview'
import { Link, paths, useRoute, type Route } from '../../lib/router'
import './home.css'
import { PhotoTable } from './PhotoTable'

/**
 * The signed-in page: a header, the beer pong table with photos and the overview, and a board below
 * with the evening pages. The header and table stay mounted between pages. See docs/features/evenings.md.
 */
export function HomePage({ me, onSignOut }: { me: Me; onSignOut: () => void }) {
  const route = useRoute()
  const { overview, reload } = useOverview()
  const key = routeKey(route)

  // Bring the board into view when an evening or a form opens; back home, return to the top.
  const boardRef = useRef<HTMLElement>(null)
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      if (route.page === 'evenings') return
    }
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    if (route.page === 'evenings') window.scrollTo({ top: 0, behavior })
    else boardRef.current?.scrollIntoView({ behavior, block: 'start' })
  }, [key])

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
          <Page key={key} route={route} overview={overview} onChanged={reload} />
        </section>
      }
    />
  )
}

function routeKey(route: Route) {
  return 'id' in route ? `${route.page}/${route.id}` : route.page
}

function Page({ route, overview, onChanged }: { route: Route; overview: Overview; onChanged: () => void }) {
  switch (route.page) {
    case 'evenings':
      return <EveningLists overview={overview} />
    case 'new-evening':
      return <EveningForm overview={overview} onChanged={onChanged} />
    case 'evening':
      return <EveningPage id={route.id} overview={overview} onChanged={onChanged} />
    case 'edit-evening':
      return <EveningForm id={route.id} overview={overview} onChanged={onChanged} />
    case 'not-found':
      return (
        <>
          <h1 className="pong-title">Siden findes ikke.</h1>
          <Link className="pong-link" href={paths.evenings()}>
            ← Alle aftener
          </Link>
        </>
      )
  }
}

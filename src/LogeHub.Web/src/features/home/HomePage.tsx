import { EveningForm } from '../evenings/EveningForm'
import { EveningPage } from '../evenings/EveningPage'
import { EveningsOverview } from '../evenings/EveningsOverview'
import '../evenings/evenings.css'
import { Link, paths, useRoute, type Route } from '../../lib/router'
import './home.css'
import { PhotoTable } from './PhotoTable'

/**
 * The home page: the beer pong table with photos in the cups, and the evening pages at the near end.
 * The table stays mounted between pages, so the photos do not reload. See docs/features/evenings.md.
 */
export function HomePage({ onSignOut }: { onSignOut: () => void }) {
  const route = useRoute()
  return <PhotoTable nearEnd={<Page key={routeKey(route)} route={route} onSignOut={onSignOut} />} />
}

function routeKey(route: Route) {
  return 'id' in route ? `${route.page}/${route.id}` : route.page
}

function Page({ route, onSignOut }: { route: Route; onSignOut: () => void }) {
  switch (route.page) {
    case 'evenings':
      return <EveningsOverview onSignOut={onSignOut} />
    case 'new-evening':
      return <EveningForm />
    case 'evening':
      return <EveningPage id={route.id} />
    case 'edit-evening':
      return <EveningForm id={route.id} />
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

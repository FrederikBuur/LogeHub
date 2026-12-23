import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent } from 'react'

/**
 * A small router on the History API: enough for a handful of pages, without a package.
 * See docs/decisions.md.
 */
export type Route =
  | { page: 'evenings' }
  | { page: 'new-evening' }
  | { page: 'evening'; id: string }
  | { page: 'edit-evening'; id: string }
  | { page: 'play' }
  | { page: 'meyer' }
  | { page: 'runner' }
  | { page: 'hook' }
  | { page: 'games' }
  | { page: 'new-game' }
  | { page: 'game'; id: string }
  | { page: 'edit-game'; id: string }
  | { page: 'jokes' }
  /** With `eveningId`, the joke is for that evening, and the popup goes back to it. */
  | { page: 'new-joke'; eveningId?: string }
  | { page: 'edit-joke'; id: string }
  | { page: 'photos' }
  | { page: 'not-found' }

export const paths = {
  evenings: () => '/',
  newEvening: () => '/aftener/ny',
  evening: (id: string) => `/aftener/${id}`,
  editEvening: (id: string) => `/aftener/${id}/rediger`,
  play: () => '/spil',
  meyer: () => '/spil/meyer',
  runner: () => '/spil/hjem-fra-logen',
  hook: () => '/spil/agent-paa-krogen',
  games: () => '/spil/regler',
  newGame: () => '/spil/ny',
  game: (id: string) => `/spil/${id}`,
  editGame: (id: string) => `/spil/${id}/rediger`,
  jokes: () => '/jokes',
  newJoke: (eveningId?: string) => (eveningId ? `/jokes/ny/${eveningId}` : '/jokes/ny'),
  editJoke: (id: string) => `/jokes/${id}/rediger`,
  photos: () => '/billeder',
}

export function parseRoute(pathname: string): Route {
  const parts = pathname.split('/').filter(Boolean)
  if (parts.length === 0) return { page: 'evenings' }
  if (parts[0] === 'aftener') {
    if (parts.length === 2 && parts[1] === 'ny') return { page: 'new-evening' }
    if (parts.length === 2) return { page: 'evening', id: parts[1] }
    if (parts.length === 3 && parts[2] === 'rediger') return { page: 'edit-evening', id: parts[1] }
  }
  if (parts[0] === 'spil') {
    if (parts.length === 1) return { page: 'play' }
    if (parts.length === 2 && parts[1] === 'meyer') return { page: 'meyer' }
    if (parts.length === 2 && parts[1] === 'hjem-fra-logen') return { page: 'runner' }
    if (parts.length === 2 && parts[1] === 'agent-paa-krogen') return { page: 'hook' }
    if (parts.length === 2 && parts[1] === 'regler') return { page: 'games' }
    if (parts.length === 2 && parts[1] === 'ny') return { page: 'new-game' }
    if (parts.length === 2) return { page: 'game', id: parts[1] }
    if (parts.length === 3 && parts[2] === 'rediger') return { page: 'edit-game', id: parts[1] }
  }
  if (parts[0] === 'jokes') {
    if (parts.length === 1) return { page: 'jokes' }
    if (parts.length <= 3 && parts[1] === 'ny') return { page: 'new-joke', eveningId: parts[2] }
    if (parts.length === 3 && parts[2] === 'rediger') return { page: 'edit-joke', id: parts[1] }
  }
  if (parts[0] === 'billeder' && parts.length === 1) return { page: 'photos' }
  return { page: 'not-found' }
}

const NAVIGATE_EVENT = 'logehub:navigate'

export function navigate(path: string, { replace = false } = {}) {
  if (replace) window.history.replaceState(null, '', path)
  else window.history.pushState(null, '', path)
  window.dispatchEvent(new Event(NAVIGATE_EVENT))
}

/** The current route. Updates on links, `navigate` and the browser's back and forward buttons. */
export function useRoute(): Route {
  const [pathname, setPathname] = useState(window.location.pathname)
  useEffect(() => {
    const update = () => setPathname(window.location.pathname)
    window.addEventListener('popstate', update)
    window.addEventListener(NAVIGATE_EVENT, update)
    return () => {
      window.removeEventListener('popstate', update)
      window.removeEventListener(NAVIGATE_EVENT, update)
    }
  }, [])
  return parseRoute(pathname)
}

/** A link that changes page without reloading. Ctrl/Cmd-click still opens a new tab. */
export function Link({ href, onClick, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event)
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return
    }
    event.preventDefault()
    navigate(href)
  }
  return <a href={href} onClick={handleClick} {...props} />
}

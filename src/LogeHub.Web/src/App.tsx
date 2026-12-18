import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { ApiError } from './api/client'
import { getMe, type Me } from './api/me'
import { NamePage } from './features/auth/NamePage'
import { SignInPage } from './features/auth/SignInPage'
import { HomePage } from './features/home/HomePage'
import { supabase } from './lib/supabase'

type MeState =
  | { status: 'loading' }
  | { status: 'loaded'; me: Me }
  | { status: 'not-invited' }
  | { status: 'error' }

/**
 * Picks the screen from the sign-in state: sign-in, enter your name, or home.
 * A router comes with Evenings, which needs real URLs.
 */
export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [meState, setMeState] = useState<MeState>({ status: 'loading' })

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => setSession(newSession))
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    setMeState({ status: 'loading' })
    getMe()
      .then((me) => !cancelled && setMeState({ status: 'loaded', me }))
      .catch((e) => {
        if (cancelled) return
        const notInvited = e instanceof ApiError && e.code === 'not_invited'
        setMeState({ status: notInvited ? 'not-invited' : 'error' })
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  const signOut = () => supabase.auth.signOut()

  if (session === undefined) return null
  if (session === null) return <SignInPage />

  switch (meState.status) {
    case 'loading':
      return null
    case 'not-invited':
      return (
        <main className="page">
          <p>LogeHub er kun for Logen.</p>
          <button type="button" onClick={signOut}>
            Log ud
          </button>
        </main>
      )
    case 'error':
      return (
        <main className="page">
          <p className="error">Noget gik galt. Prøv igen senere.</p>
          <button type="button" onClick={signOut}>
            Log ud
          </button>
        </main>
      )
    case 'loaded':
      return meState.me.name === null ? (
        <NamePage onSaved={(me) => setMeState({ status: 'loaded', me })} />
      ) : (
        <HomePage me={meState.me} onSignOut={signOut} />
      )
  }
}

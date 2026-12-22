import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { ApiError } from './api/client'
import { getMe, type Me } from './api/me'
import { Waiting } from './components/Waiting'
import { BeerTable } from './features/auth/BeerTable'
import { MessagePage } from './features/auth/MessagePage'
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
 * Home routes between the evening pages itself (see lib/router.tsx).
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
      // The API can take a few seconds to start from cold.
      return <BeerTable nearEnd={<Waiting />} onSignOut={signOut} />
    case 'not-invited':
      return (
        <MessagePage
          title="Logen er kun for Logen."
          text="Den mail, du er logget ind med, er ikke inviteret."
          onSignOut={signOut}
        />
      )
    case 'error':
      return <MessagePage title="Noget gik galt" text="Prøv igen senere." onSignOut={signOut} />
    case 'loaded':
      return meState.me.name === null ? (
        <NamePage onSaved={(me) => setMeState({ status: 'loaded', me })} onSignOut={signOut} />
      ) : (
        <HomePage me={meState.me} onMeChanged={(me) => setMeState({ status: 'loaded', me })} onSignOut={signOut} />
      )
  }
}

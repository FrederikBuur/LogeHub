import { useState, type FormEvent } from 'react'
import { supabase } from '../../lib/supabase'

type Status = 'idle' | 'sending' | 'sent' | 'not-invited' | 'invite-pending' | 'error'

/**
 * Supabase error codes when sign-up is disabled (verified against local Supabase):
 * - `otp_disabled`: the email is unknown, i.e. not invited.
 * - `signup_disabled`: the email is invited, but the invite has not been accepted yet.
 */
const errorStatus: Record<string, Status> = {
  otp_disabled: 'not-invited',
  user_not_found: 'not-invited',
  signup_disabled: 'invite-pending',
}

export function SignInPage() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<Status>('idle')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setStatus('sending')

    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false, emailRedirectTo: window.location.origin },
    })

    if (!error) {
      setStatus('sent')
    } else {
      setStatus((error.code && errorStatus[error.code]) || 'error')
    }
  }

  if (status === 'sent') {
    return (
      <main className="page">
        <h1>LogeHub</h1>
        <p>Tjek din mail for et login-link.</p>
      </main>
    )
  }

  return (
    <main className="page">
      <h1>LogeHub</h1>
      <form onSubmit={handleSubmit} className="form">
        <label htmlFor="email">E-mail</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit" disabled={status === 'sending'}>
          Send login-link
        </button>
      </form>
      {status === 'not-invited' && <p className="error">LogeHub er kun for Logen.</p>}
      {status === 'invite-pending' && (
        <p className="error">Du er inviteret, men skal først bruge linket i din invitationsmail.</p>
      )}
      {status === 'error' && <p className="error">Noget gik galt. Prøv igen.</p>}
    </main>
  )
}

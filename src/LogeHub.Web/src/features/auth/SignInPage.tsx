import { useState, type FormEvent } from 'react'
import { supabase } from '../../lib/supabase'

type Status = 'idle' | 'sending' | 'sent' | 'not-invited' | 'error'

/** Supabase error codes when the email does not belong to an invited user (sign-up is disabled). */
const notInvitedCodes = ['otp_disabled', 'signup_disabled', 'user_not_found']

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
    } else if (error.code && notInvitedCodes.includes(error.code)) {
      setStatus('not-invited')
    } else {
      setStatus('error')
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
      {status === 'error' && <p className="error">Noget gik galt. Prøv igen.</p>}
    </main>
  )
}

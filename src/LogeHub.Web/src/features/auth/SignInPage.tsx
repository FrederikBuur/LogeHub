import { useEffect, useRef, useState, type FormEvent } from 'react'
import { MailIcon, PasskeyIcon } from '../../components/icons'
import { FRONT_CUP } from '../../components/pong/PongTable'
import { usePongThrow } from '../../components/pong/usePongThrow'
import { supabase } from '../../lib/supabase'
import { BeerTable } from './BeerTable'
import { passkeysSupported, resetPasskeyOffer, signInWithPasskey } from './passkeys'
import './sign-in.css'

type Status =
  | 'idle'
  | 'sending'
  | 'sent'
  | 'missing'
  | 'invalid'
  | 'not-invited'
  | 'invite-pending'
  | 'link-expired'
  | 'error'
  | 'passkey-waiting'
  | 'passkey-cancelled'
  | 'passkey-unknown'
  | 'passkey-error'

/**
 * Supabase error codes when sign-up is disabled (verified against local Supabase):
 * - `otp_disabled`: the email is unknown, i.e. not invited.
 * - `signup_disabled`: the email is invited, but the invite has not been accepted yet.
 *
 * `otp_expired` comes from a failed email link instead (see readLinkError): it has expired or was already used.
 */
const errorStatus: Record<string, Status> = {
  otp_disabled: 'not-invited',
  user_not_found: 'not-invited',
  signup_disabled: 'invite-pending',
  otp_expired: 'link-expired',
}

const errorMessages: Partial<Record<Status, string>> = {
  missing: 'Skriv din mail.',
  invalid: 'Det ligner ikke en mailadresse. Tjek den og prøv igen.',
  'not-invited': 'Logen er kun for Logen. Den mail er ikke inviteret.',
  'invite-pending': 'Du er inviteret, men skal først bruge linket i din invitationsmail.',
  'link-expired':
    'Linket er udløbet eller allerede brugt. Har du logget ind før, så skriv din mail for at få et nyt login-link. Ellers skal du bede om en ny invitation.',
  error: 'Noget gik galt. Prøv igen.',
}

/** Shown under the passkey button; the errors above are shown under the email field. */
const passkeyErrorMessages: Partial<Record<Status, string>> = {
  'passkey-cancelled': 'Du blev ikke logget ind. Prøv igen, eller få et login-link på mail.',
  'passkey-unknown': 'Adgangsnøglen virker ikke længere. Få et login-link på mail i stedet.',
  'passkey-error': 'Noget gik galt. Prøv igen.',
}

/** When an invite or login link fails, Supabase redirects here with the error in the URL fragment. */
function readLinkError(): Status {
  const params = new URLSearchParams(window.location.hash.slice(1))
  if (!params.has('error')) return 'idle'
  return errorStatus[params.get('error_code') ?? ''] ?? 'error'
}

/** The last email a magic link was sent to, so the field is filled in next time on this device. */
const LAST_EMAIL_KEY = 'logehub.lastEmail'

function readLastEmail() {
  try {
    return localStorage.getItem(LAST_EMAIL_KEY) ?? ''
  } catch {
    return ''
  }
}

function saveLastEmail(email: string) {
  try {
    localStorage.setItem(LAST_EMAIL_KEY, email)
  } catch {
    // Storage can be unavailable (e.g. private mode); prefilling is only a convenience.
  }
}

/** Sign-in with a magic link, or with a passkey added on an earlier visit. When the link is sent, the ball lands in the front cup. */
export function SignInPage() {
  const [email, setEmail] = useState(readLastEmail)
  const [status, setStatus] = useState<Status>(readLinkError)
  const pong = usePongThrow()
  const inputRef = useRef<HTMLInputElement>(null)
  const sentHeadingRef = useRef<HTMLHeadingElement>(null)

  // Remove a link error from the URL, so it is not shown again on reload.
  useEffect(() => {
    if (new URLSearchParams(window.location.hash.slice(1)).has('error')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
  }, [])

  // Move focus with the change of view, so keyboard and screen reader users follow along.
  useEffect(() => {
    if (status === 'sent') sentHeadingRef.current?.focus()
  }, [status])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const validity = inputRef.current?.validity
    if (!email.trim()) return fail('missing')
    if (validity?.typeMismatch) return fail('invalid')

    setStatus('sending')
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false, emailRedirectTo: window.location.origin },
    })

    if (error) return fail((error.code && errorStatus[error.code]) || 'error')
    saveLastEmail(email.trim())
    resetPasskeyOffer()
    await pong.throwBall(FRONT_CUP)
    setStatus('sent')
  }

  async function handlePasskey() {
    setStatus('passkey-waiting')
    const result = await signInWithPasskey()
    // On success App replaces this page once it sees the session.
    if (result === 'cancelled') setStatus('passkey-cancelled')
    else if (result === 'unknown-passkey') setStatus('passkey-unknown')
    else if (result === 'error') setStatus('passkey-error')
  }

  function fail(next: Status) {
    setStatus(next)
    inputRef.current?.focus()
  }

  function startOver() {
    setEmail('')
    setStatus('idle')
  }

  const sent = status === 'sent'
  const busy = status === 'sending' || status === 'passkey-waiting'
  const error = errorMessages[status]
  const passkeyError = passkeyErrorMessages[status]

  return (
    <BeerTable
      pong={pong}
      hitCup={sent ? FRONT_CUP : null}
      nearEnd={
        <div className="sign-in">
          {sent ? (
            <>
              <h1 className="pong-title" ref={sentHeadingRef} tabIndex={-1}>
                Tjek din mail
              </h1>
              <p className="pong-lead">
                Vi har sendt et login-link til <strong>{email.trim()}</strong>. Åbn mailen og tryk på linket for at komme ind.
              </p>
              <button type="button" className="pong-link sign-in-restart" onClick={startOver}>
                Brug en anden mail
              </button>
            </>
          ) : (
            <>
              <h1 className="pong-title">Log ind</h1>
              {passkeysSupported && (
                <>
                  <button type="button" className="pong-button" onClick={handlePasskey} disabled={busy}>
                    <PasskeyIcon />
                    {status === 'passkey-waiting' ? 'Logger ind…' : 'Log ind med adgangsnøgle'}
                  </button>
                  {passkeyError && (
                    <p className="pong-error" role="alert">
                      {passkeyError}
                    </p>
                  )}
                  <p className="sign-in-or">eller</p>
                </>
              )}
              <form className="sign-in-mail" onSubmit={handleSubmit} noValidate>
                <input
                  ref={inputRef}
                  id="email"
                  name="email"
                  className="pong-input"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="send"
                  autoFocus
                  aria-label="E-mail"
                  placeholder="Din mail"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={error !== undefined && status !== 'link-expired'}
                  aria-describedby={error ? 'email-error' : undefined}
                />
                <button type="submit" className="pong-button" disabled={busy}>
                  <MailIcon />
                  {status === 'sending' ? 'Sender…' : 'Send link'}
                </button>
                {error && (
                  <p id="email-error" className="pong-error" role="alert">
                    {error}
                  </p>
                )}
              </form>
            </>
          )}
        </div>
      }
    />
  )
}

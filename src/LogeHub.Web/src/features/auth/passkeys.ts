import { supabase } from '../../lib/supabase'

/** Passkeys (Face ID, fingerprint, device PIN) as a second way to sign in. See docs/features/passkeys.md. */
export const passkeysSupported = 'PublicKeyCredential' in window

type PasskeyResult = 'ok' | 'cancelled' | 'unknown-passkey' | 'error'

type PasskeyError = { name: string; code?: unknown }

function toResult(error: PasskeyError | null): PasskeyResult {
  if (!error) return 'ok'
  // Browsers give the same error for a cancelled prompt and for no passkey on the device.
  if (error.name === 'NotAllowedError' || error.name === 'AbortError') return 'cancelled'
  // A passkey Supabase does not know comes back as `webauthn_verification_failed` (verified against Supabase Auth),
  // although the docs name `webauthn_credential_not_found`.
  if (error.code === 'webauthn_verification_failed' || error.code === 'webauthn_credential_not_found') {
    return 'unknown-passkey'
  }
  return 'error'
}

/** Signs in with a passkey on this device. App picks up the new session. */
export async function signInWithPasskey(): Promise<PasskeyResult> {
  const { error } = await supabase.auth.signInWithPasskey()
  if (!error) hidePasskeyOffer()
  return toResult(error)
}

/** Adds a passkey for the signed-in member on this device. */
export async function addPasskey(): Promise<PasskeyResult> {
  const { error } = await supabase.auth.registerPasskey()
  const code: unknown = error?.code
  const alreadyAdded = code === 'ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED' || code === 'webauthn_credential_exists'
  const result = alreadyAdded ? 'ok' : toResult(error)
  if (result === 'ok') hidePasskeyOffer()
  return result
}

/** Set when this device should not offer to add a passkey. Cleared when a new login link is requested. */
const OFFER_HIDDEN_KEY = 'logehub.passkeyOfferHidden'

export function shouldOfferPasskey() {
  if (!passkeysSupported) return false
  try {
    return localStorage.getItem(OFFER_HIDDEN_KEY) === null
  } catch {
    return false
  }
}

export function hidePasskeyOffer() {
  try {
    localStorage.setItem(OFFER_HIDDEN_KEY, '1')
  } catch {
    // Storage can be unavailable (e.g. private mode); then the offer is never shown.
  }
}

export function resetPasskeyOffer() {
  try {
    localStorage.removeItem(OFFER_HIDDEN_KEY)
  } catch {
    // See hidePasskeyOffer.
  }
}

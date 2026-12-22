import { useState } from 'react'
import { addPasskey, hidePasskeyOffer, shouldOfferPasskey } from './passkeys'
import './passkey-offer.css'

type Status = 'offer' | 'adding' | 'error' | 'added' | 'hidden'

/** Offers a member who signed in by mail to add a passkey on this device. */
export function PasskeyOffer() {
  const [status, setStatus] = useState<Status>(() => (shouldOfferPasskey() ? 'offer' : 'hidden'))

  async function add() {
    setStatus('adding')
    const result = await addPasskey()
    setStatus(result === 'ok' ? 'added' : result === 'cancelled' ? 'offer' : 'error')
  }

  function dismiss() {
    hidePasskeyOffer()
    setStatus('hidden')
  }

  if (status === 'hidden') return null
  if (status === 'added') {
    return (
      <p className="passkey-offer" role="status">
        Klar. Næste gang kan du logge ind med adgangsnøgle.
      </p>
    )
  }
  return (
    <section className="passkey-offer" aria-labelledby="passkey-offer-title">
      <h2 id="passkey-offer-title">Log hurtigere ind næste gang</h2>
      <p>Brug Face ID, fingeraftryk eller pinkode i stedet for at vente på en mail.</p>
      {status === 'error' && (
        <p className="pong-error" role="alert">
          Noget gik galt. Prøv igen.
        </p>
      )}
      <div className="passkey-offer-actions">
        <button type="button" className="pong-button" onClick={add} disabled={status === 'adding'}>
          Tilføj adgangsnøgle
        </button>
        <button type="button" className="pong-link" onClick={dismiss} disabled={status === 'adding'}>
          Ikke nu
        </button>
      </div>
    </section>
  )
}

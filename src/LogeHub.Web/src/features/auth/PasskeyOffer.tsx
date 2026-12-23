import { useEffect, useState } from 'react'
import { BottomBar } from '../../components/BottomBar'
import { addPasskey, hidePasskeyOffer, shouldOfferPasskey } from './passkeys'

type Status = 'offer' | 'adding' | 'error' | 'added' | 'hidden'

/** How long the confirmation stays before the bar goes away. */
const ADDED_MS = 6000

/** A bar along the bottom of the screen, offering a member who signed in by mail to add a passkey on this device. */
export function PasskeyOffer() {
  const [status, setStatus] = useState<Status>(() => (shouldOfferPasskey() ? 'offer' : 'hidden'))

  useEffect(() => {
    if (status !== 'added') return
    const timer = setTimeout(() => setStatus('hidden'), ADDED_MS)
    return () => clearTimeout(timer)
  }, [status])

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
  return (
    <BottomBar label="Adgangsnøgle">
      {status === 'added' ? (
        <p role="status">Klar. Næste gang kan du logge ind med adgangsnøgle.</p>
      ) : (
        <>
          <div className="bottom-bar-text">
            <h2>Log hurtigere ind næste gang</h2>
            <p className="dialog-note">Brug Face ID, fingeraftryk eller pinkode i stedet for at vente på en mail.</p>
            {status === 'error' && (
              <p className="pong-error" role="alert">
                Noget gik galt. Prøv igen.
              </p>
            )}
          </div>
          <div className="bottom-bar-actions">
            <button type="button" className="pong-button" onClick={add} disabled={status === 'adding'}>
              Tilføj adgangsnøgle
            </button>
            <button type="button" className="pong-button pong-button-secondary" onClick={dismiss} disabled={status === 'adding'}>
              Ikke nu
            </button>
          </div>
        </>
      )}
    </BottomBar>
  )
}

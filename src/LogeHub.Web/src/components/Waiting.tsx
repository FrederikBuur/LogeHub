import { useEffect, useState } from 'react'

/** After this long, explain that the API is starting from cold (it scales to zero). */
const SLOW_AFTER_MS = 3_000

/** "Henter…" with a bouncing ball, and a note about the server waking up if it takes a while. */
export function Waiting({ text = 'Henter…' }: { text?: string }) {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="waiting" role="status">
      <span className="waiting-ball" aria-hidden="true" />
      <span>{slow ? 'Serveren vågner. Det tager lige et øjeblik…' : text}</span>
    </div>
  )
}

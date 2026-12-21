import { BeerTable } from './BeerTable'

/** A signed-in dead end, such as "not invited": a heading, a line of text and "Log ud". */
export function MessagePage({ title, text, onSignOut }: { title: string; text: string; onSignOut: () => void }) {
  return (
    <BeerTable
      onSignOut={onSignOut}
      nearEnd={
        <>
          <h1 className="pong-title">{title}</h1>
          <p className="pong-lead">{text}</p>
          <button type="button" className="pong-button" onClick={onSignOut}>
            Log ud
          </button>
        </>
      }
    />
  )
}

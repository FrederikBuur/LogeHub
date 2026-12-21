import type { Rotation, RotationStatus as Status } from '../../api/rotation'

const labels: Record<Status, string> = {
  held: 'Holdt',
  planned: 'Planlagt',
  not_held: 'Mangler',
}

/** The current season: who has hosted, who has an evening planned and who is missing. See docs/features/host-rotation.md. */
export function RotationStatus({ rotation }: { rotation: Rotation }) {
  const held = rotation.members.filter((m) => m.status === 'held').length
  const planned = rotation.members.filter((m) => m.status === 'planned').length

  return (
    <section className="rotation" aria-labelledby="rotation-heading">
      <h2 id="rotation-heading" className="evening-kicker">
        Sæson {rotation.season}
      </h2>
      <p className="rotation-summary">
        {held} af {rotation.members.length} har været vært{planned > 0 && `, ${planned} planlagt`}
      </p>
      <ul className="rotation-list">
        {rotation.members.map((member) => (
          <li key={member.id} className="rotation-member">
            <Mark status={member.status} />
            <span>{member.name}</span>
            <span className="visually-hidden">: {labels[member.status]}</span>
          </li>
        ))}
      </ul>
      <p className="rotation-legend" aria-hidden="true">
        {(Object.keys(labels) as Status[]).map((status) => (
          <span key={status}>
            <Mark status={status} /> {labels[status]}
          </span>
        ))}
      </p>
    </section>
  )
}

function Mark({ status }: { status: Status }) {
  return (
    <svg className={`rotation-mark rotation-mark-${status}`} viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="8.5" />
      {status !== 'not_held' && <path d="M5.8 10.4 8.7 13.2 14.4 7" />}
    </svg>
  )
}

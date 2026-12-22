import type { Rotation, RotationStatus as Status } from '../../api/rotation'

/** In display order: the counts and the members both follow it. */
const labels: Record<Status, string> = {
  held: 'Holdt',
  planned: 'Planlagt',
  not_held: 'Mangler',
}
const statuses = Object.keys(labels) as Status[]

/** The current season: who has hosted, who has an evening planned and who is missing. See docs/features/host-rotation.md. */
export function RotationStatus({ rotation }: { rotation: Rotation }) {
  const count = (status: Status) => rotation.members.filter((m) => m.status === status).length

  // The API sorts by name, which is kept within each status.
  const members = statuses.flatMap((status) => rotation.members.filter((m) => m.status === status))

  return (
    <section className="rotation" aria-label={`Sæson ${rotation.season}`}>
      <h2 className="rotation-heading">Sæson {rotation.season}</h2>
      {/* The counts double as the legend for the marks. */}
      <p className="rotation-summary">
        {statuses.map((status) => (
          <span key={status}>
            <Mark status={status} /> {count(status)} {labels[status].toLowerCase()}
          </span>
        ))}
      </p>
      <ul className="rotation-list">
        {members.map((member) => (
          <li key={member.id} className="rotation-member">
            <Mark status={member.status} />
            <span className="rotation-name" title={member.name}>
              {member.name}
            </span>
            <span className="visually-hidden">: {labels[member.status]}</span>
          </li>
        ))}
      </ul>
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

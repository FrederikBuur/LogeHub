import { getEvenings, type Evening } from '../../api/evenings'
import { getRotation, type Rotation } from '../../api/rotation'
import { useFetched, type Fetched } from '../../lib/useFetched'

export type Overview = Fetched<{ evenings: Evening[]; rotation: Rotation }>

async function fetchOverview() {
  const [evenings, rotation] = await Promise.all([getEvenings(), getRotation()])
  return { evenings, rotation }
}

/**
 * All evenings and the rotation, shared by the table and the pages below it.
 * `reload` fetches again after a change and keeps showing the old data meanwhile.
 */
export function useOverview() {
  const { state: overview, reload } = useFetched(fetchOverview)
  return { overview, reload }
}

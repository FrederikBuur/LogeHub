import { getMembers, type Member } from '../../api/members'
import { useFetched, type Fetched } from '../../lib/useFetched'

export type Members = Fetched<{ members: Member[] }>

const fetchMembers = async () => ({ members: await getMembers() })

/** The members to choose from in the forms and in Meyer. Fetched with the page, so a form opens at its full size. */
export function useMembers() {
  const { state: members, reload } = useFetched(fetchMembers)
  return { members, reload }
}

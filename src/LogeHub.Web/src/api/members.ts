import { apiFetch } from './client'

export type Member = {
  id: string
  name: string
}

/** Members who have entered their name, sorted by name. */
export const getMembers = () => apiFetch<Member[]>('/api/members')

import { apiFetch } from './client'

export type Me = {
  id: string
  /** Null until the member has entered their name. */
  name: string | null
  email: string
}

export const getMe = () => apiFetch<Me>('/api/me')

export const setName = (name: string) =>
  apiFetch<Me>('/api/me', { method: 'PUT', body: JSON.stringify({ name }) })

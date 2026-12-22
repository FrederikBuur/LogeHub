import { supabase } from '../lib/supabase'

/**
 * The API's base URL. Empty locally, so calls stay relative and go through the Vite proxy;
 * the Container App's URL in production.
 */
const apiUrl = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

/** An error response from the API, with the machine-readable codes it returned. */
export class ApiError extends Error {
  readonly status: number
  /** Problem details `code`, e.g. `not_invited`. */
  readonly code: string | undefined
  /** Validation errors per field, e.g. `{ name: ['required'] }`. */
  readonly errors: Record<string, string[]>

  constructor(status: number, code: string | undefined, errors: Record<string, string[]>) {
    super(`API request failed with ${status}${code ? ` (${code})` : ''}`)
    this.status = status
    this.code = code
    this.errors = errors
  }
}

/** Calls the LogeHub API with the signed-in user's access token. */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { data } = await supabase.auth.getSession()
  const headers = new Headers(init.headers)
  if (data.session) {
    headers.set('Authorization', `Bearer ${data.session.access_token}`)
  }
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${apiUrl}${path}`, { ...init, headers })
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}))
    throw new ApiError(response.status, problem.code, problem.errors ?? {})
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

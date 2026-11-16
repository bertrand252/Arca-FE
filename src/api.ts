// API client for the Arca backend (docs/api.md). Requests go to /api/ on the
// frontend's own origin; in development the Vite proxy forwards them to the
// backend (vite.config.ts, ARCA_API_URL in .env.local).
import * as mockAuth from './mocks/auth'

// VITE_USE_MOCKS=true runs the UI on the dummy data in src/mocks/, without a backend.
export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === 'true'

// No role: /api/me/ does not return one (docs/api.md, gap 9). Only the mocks set it.
export type User = { username: string; role?: string }

export class ApiError extends Error {
  status: number
  body: unknown
  constructor(status: number, message: string, body: unknown) {
    super(message)
    this.status = status
    this.body = body
  }
}

// App sets this to return to Login when the session is gone (401/403).
let onSessionLost = () => {}
export function setSessionLostHandler(handler: () => void) {
  onSessionLost = handler
}

function cookie(name: string) {
  return document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))?.[1]
}

// ponytail: the backend has no CSRF endpoint yet, so the first token comes from
// the admin login page. Switch to GET /api/csrf/ here once Wir adds it.
async function csrfToken() {
  if (!cookie('csrftoken')) await fetch('/admin/login/', { credentials: 'same-origin' })
  return cookie('csrftoken') ?? ''
}

// Error bodies: {"error"}, {"errors": [...]}, {"errors": {field: [...]}}, {"detail"}, or HTML.
function errorMessage(body: unknown, status: number) {
  if (body && typeof body === 'object') {
    const { error, detail, errors } = body as Record<string, unknown>
    if (typeof error === 'string') return error
    if (typeof detail === 'string') return detail
    if (Array.isArray(errors)) return errors.join(' ')
    if (errors && typeof errors === 'object') return Object.values(errors).flat().join(' ')
  }
  return `Request failed (${status}).`
}

type Options = { method?: string; json?: unknown; body?: BodyInit }

// Returns the parsed JSON body, or undefined for 204 and non-JSON answers.
export async function api<T>(path: string, { method = 'GET', json, body }: Options = {}): Promise<T> {
  const headers: Record<string, string> = {}
  if (method !== 'GET') headers['X-CSRFToken'] = await csrfToken() // read every time: login rotates it
  if (json !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(json)
  }
  const response = await fetch(path, { method, headers, body, credentials: 'same-origin' })
  const isJson = response.headers.get('Content-Type')?.includes('application/json')
  const data = response.status !== 204 && isJson ? await response.json() : undefined
  if (!response.ok) {
    if ((response.status === 401 || response.status === 403) && path !== '/api/login/') onSessionLost()
    throw new ApiError(response.status, errorMessage(data, response.status), data)
  }
  return data as T
}

export async function login(username: string, password: string): Promise<User> {
  if (USE_MOCKS) return mockAuth.login(username, password)
  await api('/api/login/', { method: 'POST', json: { username, password } })
  return me()
}

// The signed-in user, or null when there is no session.
export async function currentUser(): Promise<User | null> {
  if (USE_MOCKS) return null
  try {
    return await me()
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) return null
    throw error
  }
}

async function me(): Promise<User> {
  const { username } = await api<{ username: string }>('/api/me/')
  return { username }
}

export async function logout() {
  if (!USE_MOCKS) await api('/api/logout/', { method: 'POST' })
}

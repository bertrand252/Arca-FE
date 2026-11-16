// API client for the Arca backend (docs/api.md). Requests go to /api/ on the
// frontend's own origin; in development the Vite proxy forwards them to the
// backend (vite.config.ts, ARCA_API_URL in .env.local).
import * as mockAuth from './mocks/auth'
import { formatBytes, formatDate, type FileEntry, type Folder, type Protection, type Version } from './mocks/files'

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

type Options = { method?: string; json?: unknown; body?: BodyInit; raw?: boolean }

// Returns the parsed JSON body, or undefined for 204 and non-JSON answers.
// raw: returns the Response itself when it is OK (downloads).
export async function api<T>(path: string, { method = 'GET', json, body, raw }: Options = {}): Promise<T> {
  const headers: Record<string, string> = {}
  if (method !== 'GET') headers['X-CSRFToken'] = await csrfToken() // read every time: login rotates it
  if (json !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(json)
  }
  const response = await fetch(path, { method, headers, body, credentials: 'same-origin' })
  if (raw && response.ok) return response as T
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

// --- Files --------------------------------------------------------------------
// API answers are turned into the Entry shapes the Files screen already uses
// (src/mocks/files.ts), so the screen works the same on mocks and on the API.

type ApiProtection = {
  is_protected: boolean
  verification_status: string // verified | pending | failed | missing | unavailable
  compression_algorithm: string | null
  stored_size_bytes: number | null
  compression_ratio: number | null
}
type ApiFolder = { id: number; name: string; path: string }
type ApiFile = {
  id: number
  name: string
  path: string
  size_bytes: number
  updated_at: string
  protection: ApiProtection
  // Detail only:
  sha256?: string
  uploader?: { username: string }
  current_version?: { id: number; version_number: number; created_at: string }
}
type ApiVersion = { id: number; version_number: number; size_bytes: number; created_at: string }
export type Breadcrumb = { id: number | null; name: string }

// "/Documents/notes.txt" → ["Documents"], the folders above the item.
const parentPath = (path: string) => path.split('/').filter(Boolean).slice(0, -1)
const extension = (name: string) => (name.includes('.') ? name.split('.').pop()!.toUpperCase() : 'File')
const date = (iso: string) => formatDate(new Date(iso))

// Never Protected unless verified: is_protected is the only way to "protected".
function protectionOf(p: ApiProtection): Protection {
  return p.is_protected ? 'protected' : p.verification_status === 'pending' ? 'pending' : 'no-copy'
}
const reasons: Record<string, string> = {
  verified: '—',
  pending: 'Verification pending',
  failed: 'Backup copy does not match',
  missing: 'No backup copy of this version',
  unavailable: 'Backup storage cannot be read',
}
const backupCopies: Record<string, string> = { pending: 'Stored', failed: 'Not valid', missing: 'None', unavailable: 'Unknown' }

function toFolder(f: ApiFolder): Folder {
  return { kind: 'folder', id: f.id, name: f.name, path: parentPath(f.path), modified: '—' }
}

function toFile(f: ApiFile): FileEntry {
  const p = f.protection
  const size = formatBytes(f.size_bytes)
  const compressed = p.is_protected && p.compression_algorithm && p.compression_ratio && p.stored_size_bytes !== null
  return {
    kind: 'file',
    id: f.id,
    name: f.name,
    path: parentPath(f.path),
    type: extension(f.name),
    size,
    modified: date(f.updated_at),
    uploadedBy: f.uploader?.username ?? '—',
    versions: f.current_version
      ? [{ id: f.current_version.id, number: f.current_version.version_number, modified: date(f.current_version.created_at), size }]
      : [],
    protection: protectionOf(p),
    reason: reasons[p.verification_status] ?? 'Not verified',
    backupCopy: p.is_protected ? (p.compression_algorithm ? 'Stored, compressed' : 'Stored') : (backupCopies[p.verification_status] ?? 'None'),
    compression: compressed ? `${p.compression_ratio!.toFixed(2)}× (${size} → ${formatBytes(p.stored_size_bytes!)})` : '—',
    sha256: f.sha256 ? `${f.sha256.slice(0, 12)}...${f.sha256.slice(-4)}` : '—',
    verification: p.is_protected ? 'Verified' : p.verification_status === 'pending' ? 'Pending' : 'Not verified',
  }
}

const query = (params: Record<string, string | number | null | undefined>) => {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) if (value !== null && value !== undefined && value !== '') search.set(key, String(value))
  return search.toString() ? `?${search}` : ''
}

// One folder level: breadcrumbs from Home, then its folders and files. Root is null.
export async function listFolder(folderId: number | null) {
  const data = await api<{ breadcrumbs: Breadcrumb[]; folders: ApiFolder[]; files: ApiFile[] }>(
    `/api/folders/${query({ folder_id: folderId })}`,
  )
  return { breadcrumbs: data.breadcrumbs, entries: [...data.folders.map(toFolder), ...data.files.map(toFile)] }
}

// File search (all folders when `search` is not blank), Unprotected filter and
// name / date order. ordering: name | -name | modified_at | -modified_at.
export async function listFiles(params: { folderId: number | null; search: string; ordering: string; unprotected: boolean }) {
  const data = await api<{ files: ApiFile[] }>(
    `/api/files/${query({
      folder_id: params.folderId,
      search: params.search.trim(),
      ordering: params.ordering,
      protection: params.unprotected ? 'unprotected' : null,
    })}`,
  )
  return data.files.map(toFile)
}

export async function getFile(id: number) {
  return toFile((await api<{ file: ApiFile }>(`/api/files/${id}/`)).file)
}

const imageTypes = new Set(['PNG', 'JPG', 'JPEG', 'GIF', 'WEBP', 'SVG'])

// Oldest first, as the Versions screen expects. Images get their download URL as `url`
// so View can show them (same origin, so the session cookie is sent).
export async function getVersions(file: FileEntry): Promise<Version[]> {
  const data = await api<{ versions: ApiVersion[] }>(`/api/files/${file.id}/versions/`)
  return data.versions.reverse().map((v) => ({
    id: v.id,
    number: v.version_number,
    modified: date(v.created_at),
    size: formatBytes(v.size_bytes),
    url: imageTypes.has(file.type) ? versionDownloadUrl(file.id!, v.id) : undefined,
  }))
}

// version_id is the history row's id, not its version number.
export const versionDownloadUrl = (fileId: number, versionId: number) => `/api/files/${fileId}/versions/${versionId}/download/`

export const fileDownloadUrl = (fileId: number) => `/api/files/${fileId}/download/`

// One file (current or old version): a plain download link, so the browser
// streams it to disk at any size. The page stays open; a failed request shows
// up in the browser's download list, not in the app.
export function openDownload(path: string) {
  const link = Object.assign(document.createElement('a'), { href: path, download: '' })
  document.body.append(link) // a link inside the dialog would be removed when the dialog closes
  link.click()
  link.remove()
}

// Several files as one ZIP (POST /api/files/download/, {file_ids}). A POST
// cannot be a plain link, so the ZIP is fetched and saved under the server's
// filename ("arca-files.zip"); errors show in the dialog.
// ponytail: the whole ZIP is held in memory; fine for documents, not for tens of GB.
export async function downloadZip(fileIds: number[]) {
  const response = await api<Response>('/api/files/download/', { method: 'POST', json: { file_ids: fileIds }, raw: true })
  const disposition = response.headers.get('Content-Disposition') ?? ''
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1]
  const name = encoded ? decodeURIComponent(encoded) : (/filename="?([^";]+)"?/i.exec(disposition)?.[1] ?? 'download')
  const url = URL.createObjectURL(await response.blob())
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

// null: no quota set for this account (400 quota_not_configured).
export async function getQuota() {
  try {
    const q = await api<{ limit_bytes: number; used_bytes: number }>('/api/me/quota/')
    return { used: q.used_bytes, limit: q.limit_bytes }
  } catch (error) {
    if (error instanceof ApiError && (error.body as { code?: string } | undefined)?.code === 'quota_not_configured') return null
    throw error
  }
}

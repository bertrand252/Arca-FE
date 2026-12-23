// API client for the Arca backend (docs/api.md). Requests go to /api/ on the
// frontend's own origin; in development the Vite proxy forwards them to the
// backend (vite.config.ts, ARCA_API_URL in .env.local).
import * as mockAuth from './mocks/auth'
import {
  finished,
  formatBytes,
  formatDate,
  getState,
  nextUploadId,
  queuedWith,
  resetUploadState,
  setNoSpace,
  setUploads,
  type FileEntry,
  type Folder,
  type Protection,
  type Upload,
  type Version,
} from './mocks/files'

// VITE_USE_MOCKS=true runs the UI on the dummy data in src/mocks/, without a backend.
export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === 'true'

// No role: /api/me/ does not return one (docs/api.md, gap 7). Only the mocks set it.
export type User = { username: string; role?: string }

export class ApiError extends Error {
  status: number
  body: unknown
  retryAfter: number | null = null // seconds, from Retry-After (login 429)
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

let sessionGeneration = 0
export const getSessionGeneration = () => sessionGeneration

function reportSessionLost(generation: number) {
  if (generation === sessionGeneration) onSessionLost()
}

function cookie(name: string) {
  return document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))?.[1]
}

// The first token: GET /api/csrf/ sets the csrftoken cookie (no session).
async function csrfToken(signal?: AbortSignal) {
  if (!cookie('csrftoken')) await fetch('/api/csrf/', { credentials: 'same-origin', signal })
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
  const generation = sessionGeneration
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
    if ((response.status === 401 || response.status === 403) && path !== '/api/login/' && path !== '/api/logout/') reportSessionLost(generation)
    const error = new ApiError(response.status, errorMessage(data, response.status), data)
    const retry = Number(response.headers.get('Retry-After'))
    if (retry > 0) error.retryAfter = retry
    throw error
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
  if (USE_MOCKS) return
  const generation = sessionGeneration
  try {
    const response = await api<{ message?: string }>('/api/logout/', { method: 'POST' })
    if (response?.message !== 'Logout successful') throw new Error('Unexpected logout response.')
  } catch (error) {
    if (generation !== sessionGeneration) return
    // A rejected logout can mean either a missing session or a failed CSRF check.
    const stillSignedIn = await currentUser().catch(() => undefined)
    if (stillSignedIn !== null) throw error
  }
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
type ApiFolder = { id: number; name: string; parent_id: number | null; path: string }
type ApiFile = {
  id: number
  folder_id: number | null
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
// REASON in Details, Files and the Dashboard's Unprotected files table.
export const reasonOf = (status: string) => reasons[status] ?? 'Not verified'
const backupCopies: Record<string, string> = { pending: 'Stored', failed: 'Not valid', missing: 'None', unavailable: 'Unknown' }

function toFolder(f: ApiFolder): Folder {
  return { kind: 'folder', id: f.id, parentId: f.parent_id, name: f.name, path: parentPath(f.path), modified: '—' }
}

function toFile(f: ApiFile): FileEntry {
  const p = f.protection
  const size = formatBytes(f.size_bytes)
  const compressed = p.is_protected && p.compression_algorithm && p.compression_ratio && p.stored_size_bytes !== null
  return {
    kind: 'file',
    id: f.id,
    folderId: f.folder_id,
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
    reason: reasonOf(p.verification_status),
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
// allFolders: the Unprotected filter across every folder (no folder_id).
export async function listFiles(params: {
  folderId: number | null
  search: string
  ordering: string
  unprotected: boolean
  allFolders?: boolean
}) {
  const data = await api<{ files: ApiFile[] }>(
    `/api/files/${query({
      folder_id: params.allFolders ? null : params.folderId,
      search: params.search.trim(),
      ordering: params.ordering,
      protection: params.unprotected ? 'unprotected' : null,
      all_folders: params.allFolders ? 'true' : null,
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

// A plain download link: the browser streams the file to disk at any size, but
// a failure (for example 503, file incomplete on the server) shows only in the
// browser's download list ("Failed - Server problem" in Chrome), not in the app.
function openDownload(path: string) {
  const link = Object.assign(document.createElement('a'), { href: path, download: '' })
  document.body.append(link) // a link inside the dialog would be removed when the dialog closes
  link.click()
  link.remove()
}

// ponytail: files up to this size are fetched first, so an error (503, 404, a
// lost session) shows in the Download dialog; bigger ones use the plain link
// above to avoid holding them in memory. Raise it if the team wants more.
const FETCH_LIMIT = 100e6

// One file, current (GET /api/files/{id}/download/) or an old version.
export async function downloadFile(path: string, sizeBytes: number) {
  if (sizeBytes > FETCH_LIMIT) return openDownload(path)
  await save(await api<Response>(path, { raw: true }))
}

// Several items, or any folder, as one ZIP (POST /api/files/download/). A POST
// cannot be a plain link, so the ZIP is fetched and saved under the server's
// filename ("arca-files.zip"); errors show in the dialog.
// ponytail: the whole ZIP is held in memory; fine for documents, not for tens of GB.
export async function downloadZip(fileIds: number[], folderIds: number[]) {
  const json = { file_ids: fileIds, folder_ids: folderIds } // folders are zipped with everything inside
  await save(await api<Response>('/api/files/download/', { method: 'POST', json, raw: true }))
}

// Saves a fetched attachment under the server's filename.
async function save(response: Response) {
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

// --- Dashboard ----------------------------------------------------------------

// One disk. `path` is a server path and is never shown. Not configured or not
// readable: the UI shows "Not available".
export type Disk = { configured: boolean; available: boolean; total_bytes: number | null; used_bytes: number | null }
// Whole-NAS numbers (docs/dashboard-quota-api.md in the backend). A block whose
// status is not "ok" (unavailable, not_measured) or a null value shows as not available.
export type DashboardApi = {
  storage: { primary: Disk; redundancy: Disk } // "redundancy" is Backup storage in the UI
  state: 'all_protected' | 'needs_attention' | null
  protection: {
    status: string
    percentage: number | null
    total_bytes: number | null
    protected_bytes: number | null
    unprotected_bytes: number | null
    unprotected_file_count: number | null
  }
  compression: {
    status: string
    original_bytes: number | null
    redundancy_bytes: number | null
    space_saved_bytes: number | null
    ratio: number | null
  }
  // The signed-in user's unprotected files: up to three largest.
  unprotected: {
    accessible_file_count: number
    preview: { id: number; name: string; extension: string; size_bytes: number; verification_status: string }[]
  } | null
}
// uptime_seconds: since the server booted (shown); process_uptime_seconds is not used.
export type SystemApi = { cpu_percent: number; ram_used_bytes: number; ram_total_bytes: number; uptime_seconds: number }

export const getDashboard = () => api<DashboardApi>('/api/dashboard/')
export const getSystem = async () => (await api<{ system: SystemApi }>('/api/dashboard/system/')).system

// --- Files actions ----------------------------------------------------------
// Each action tells the Files screen to reload (onFilesChanged), so the list,
// quota and Details show what the backend now has.

const changeListeners = new Set<() => void>()
export function onFilesChanged(listener: () => void) {
  changeListeners.add(listener)
  return () => {
    changeListeners.delete(listener)
  }
}
const changed = () => changeListeners.forEach((listener) => listener())

// 507, or the quota check's 400 {"code": "quota_exceeded"}: the "Not enough space" pop-up.
export const isNoSpace = (error: unknown) =>
  error instanceof ApiError && (error.status === 507 || (error.body as { code?: string } | undefined)?.code === 'quota_exceeded')

export async function createFolder(name: string, parentId: number | null) {
  await api('/api/folders/', { method: 'POST', json: { name, parent_id: parentId } })
  changed()
}

// PATCH takes exactly one of name / folder_id (null = root).
export async function renameFile(id: number, name: string) {
  await api(`/api/files/${id}/`, { method: 'PATCH', json: { name } })
  changed()
}
export async function moveFile(id: number, folderId: number | null) {
  await api(`/api/files/${id}/`, { method: 'PATCH', json: { folder_id: folderId } })
  changed()
}

export async function deleteFile(id: number) {
  await api(`/api/files/${id}/`, { method: 'DELETE' }) // 204, no body
  changed()
}

// Brings a deleted file back to its folder and name. Allowed once per file.
export async function restoreFile(id: number) {
  await api(`/api/files/${id}/restore/`, { method: 'POST' })
  changed()
}

// Folders: PATCH takes exactly one of name / parent_id (null = Home). The
// backend refuses a name in use, a move into the folder itself or one of its
// subfolders (400), and a missing folder (404).
export async function renameFolder(id: number, name: string) {
  await api(`/api/folders/${id}/`, { method: 'PATCH', json: { name } })
  changed()
}
export async function moveFolder(id: number, parentId: number | null) {
  await api(`/api/folders/${id}/`, { method: 'PATCH', json: { parent_id: parentId } })
  changed()
}

// Hides the folder and everything in it (204). Refused when a file inside has
// already used its one restore.
export async function deleteFolder(id: number) {
  await api(`/api/folders/${id}/`, { method: 'DELETE' })
  changed()
}

// Brings the whole folder back at its old place and name. Uses up the one
// restore of every file inside.
export async function restoreFolder(id: number) {
  await api(`/api/folders/${id}/restore/`, { method: 'POST' })
  changed()
}

// --- Upload queue -------------------------------------------------------------
// One file per request, one at a time. XMLHttpRequest because fetch has no
// upload progress. The answer comes only after the backend's backup attempt,
// so a row can sit at 100% for a moment. Progress shows in the upload tray,
// like the mocks (src/mocks/files.ts holds the rows).

type Job = { upload: Upload; file: File; folderId: number | null; replaceId?: number; keepBoth: boolean }
let queue: Job[] = []
let activeUpload: AbortController | null = null

function patchUpload(id: number, change: Partial<Upload>) {
  setUploads(getState().uploads.map((u) => (u.id === id ? { ...u, ...change } : u)))
}

// New file: POST /api/files/ (multipart file, folder_id, conflict_action=keep_both).
// Replace: PUT /api/files/{id}/content/ (a new version of that file).
async function sendFile(job: Job, signal: AbortSignal, onProgress: (percent: number) => void) {
  const token = await csrfToken(signal)
  signal.throwIfAborted()
  return new Promise<{ warning: string | null }>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open(job.replaceId ? 'PUT' : 'POST', job.replaceId ? `/api/files/${job.replaceId}/content/` : '/api/files/')
    xhr.setRequestHeader('X-CSRFToken', token)
    const abort = () => xhr.abort()
    signal.addEventListener('abort', abort, { once: true })
    xhr.onloadend = () => signal.removeEventListener('abort', abort)
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100))
    xhr.onload = () => {
      try {
        const isJson = xhr.getResponseHeader('Content-Type')?.includes('application/json')
        const data = isJson ? JSON.parse(xhr.responseText) : undefined
        if (xhr.status >= 200 && xhr.status < 300) return resolve({ warning: data?.warning ?? null })
        reject(new ApiError(xhr.status, errorMessage(data, xhr.status), data))
      } catch (error) {
        reject(error)
      }
    }
    xhr.onerror = () => reject(new TypeError('Cannot reach the server.'))
    xhr.onabort = () => reject(new DOMException('Upload cancelled.', 'AbortError'))
    const form = new FormData()
    if (!job.replaceId && job.folderId !== null) form.append('folder_id', String(job.folderId))
    if (job.keepBoth) form.append('conflict_action', 'keep_both')
    form.append('file', job.file)
    xhr.send(form)
  })
}

// items: the chosen files; replaceId = the existing file to replace, keepBoth = save under a free name.
export function startApiUpload(items: { file: File; replaceId?: number; keepBoth: boolean }[], folderId: number | null) {
  const jobs: Job[] = items.map((item) => ({
    ...item,
    folderId,
    upload: { id: nextUploadId(), name: item.file.name, bytes: item.file.size, progress: 0, status: 'waiting' },
  }))
  // Files chosen while others are still uploading join the same queue (the
  // dialog closes right away, so this happens). It lives at module level, so
  // it keeps running when the user switches screens.
  queue.push(...jobs)
  setNoSpace(null)
  setUploads(queuedWith(jobs.map((j) => j.upload)))
  if (!running) void runQueue()
}

let running = false

async function runQueue() {
  running = true
  while (queue.length) {
    const job = queue[0]
    const id = job.upload.id
    const generation = sessionGeneration
    const controller = new AbortController()
    activeUpload = controller
    patchUpload(id, { status: 'uploading' })
    try {
      const { warning } = await sendFile(job, controller.signal, (progress) => {
        if (queue[0] === job) patchUpload(id, { progress })
      })
      if (queue[0] !== job) continue
      // Saved, but the backup copy could not be verified: show it, never retry.
      // (The backend's text says "redundant", which the UI never shows.)
      patchUpload(id, { status: 'uploaded', progress: 100, note: warning ? 'Saved · backup not verified' : undefined })
      changed()
    } catch (error) {
      if (queue[0] !== job) continue // cancelled: the row is already gone
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        reportSessionLost(generation)
        if (queue[0] !== job) continue
      }
      const noSpace = isNoSpace(error)
      patchUpload(id, { status: 'failed', note: noSpace ? 'Not enough space' : error instanceof Error ? error.message : 'Upload failed' })
      if (noSpace) {
        // Stop: the rest would fail the same way.
        for (const rest of queue.slice(1)) patchUpload(rest.upload.id, { status: 'failed', note: 'Not uploaded' })
        setNoSpace(queue.reduce((sum, j) => sum + j.file.size, 0))
        queue = []
      }
    } finally {
      activeUpload = null
    }
    if (queue[0] === job) queue.shift()
  }
  running = false
}

// Cancel Upload: stops the file being sent and drops the waiting ones; files
// already saved stay. ponytail: the backend's behaviour for a cancelled upload
// is still open (docs/api.md, gap 1).
export function cancelApiUpload() {
  queue = []
  activeUpload?.abort()
  setUploads(getState().uploads.filter(finished))
}

export function resetUploadSession() {
  sessionGeneration++
  queue = []
  activeUpload?.abort()
  resetUploadState()
}

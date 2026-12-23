// Mock file tree for the Files screen until the Django API contract exists (see
// docs/api.md once added). Values come from the "Bertrand - WIP" Files frames;
// see docs/files-spec.md for where the frames disagree with each other.

import { allProtected } from './dashboard'

// protected: verified backup copy. no-copy: no backup copy (red).
// pending: backup copy stored but not verified yet (yellow). Only "protected"
// counts as Protected.
export type Protection = 'protected' | 'no-copy' | 'pending'

// `id` is the backend's ID; only entries loaded from the API have one.
export type Folder = { kind: 'folder'; id?: number; parentId?: number | null; name: string; path: string[]; modified: string }

// One saved version of a file. `url` is a preview of an image: an upload in
// this session (mocks) or the version's download URL (API).
export type Version = { id?: number; number: number; modified: string; size: string; url?: string }

export type FileEntry = {
  kind: 'file'
  id?: number
  folderId?: number | null // API: the folder it is in (null = root)
  name: string
  path: string[] // folders from Home down to the file's folder
  type: string // extension shown in the TYPE column
  size: string // size of the current version
  modified: string // date of the current version
  uploadedBy: string
  versions: Version[] // oldest first; the last one is the current version
  protection: Protection
  reason: string
  backupCopy: string
  compression: string
  sha256: string
  verification: string
}

export type Entry = Folder | FileEntry

const finalProject = ['Projects', 'Final Project']

const initialEntries: Entry[] = [
  { kind: 'folder', name: 'Projects', path: [], modified: '29 Sep 2026  14:21' },
  { kind: 'folder', name: 'Final Project', path: ['Projects'], modified: '29 Sep 2026  14:21' },
  { kind: 'folder', name: 'Research', path: finalProject, modified: '29 Sep 2026  14:21' },
  { kind: 'folder', name: 'Archive', path: finalProject, modified: '29 Sep 2026  14:21' },
  {
    kind: 'file',
    name: 'dataset_2026.csv',
    path: finalProject,
    type: 'CSV',
    size: '48.2 GB',
    modified: '29 Sep 2026  14:21',
    uploadedBy: 'Seann',
    // Main Page 328:3, made consistent (Bertrand, 2026-10-29): four versions,
    // the newest (04) is current. Figma lists 01–03 with CURRENT on 01.
    versions: [
      { number: 1, modified: '22 Sep 2026  16:05', size: '48.2 GB' },
      { number: 2, modified: '25 Sep 2026  10:32', size: '48.2 GB' },
      { number: 3, modified: '27 Sep 2026  09:40', size: '48.2 GB' },
      { number: 4, modified: '29 Sep 2026  14:21', size: '48.2 GB' },
    ],
    protection: 'no-copy',
    reason: 'Backup storage full',
    backupCopy: 'None',
    compression: '—',
    sha256: '8f4293e6d4c2...a91c',
    verification: 'Not verified',
  },
  {
    kind: 'file',
    name: 'drone_scan.png',
    path: finalProject,
    type: 'PNG',
    size: '1.8 GB',
    modified: '28 Sep 2026  18:42',
    uploadedBy: 'Seann',
    versions: [{ number: 1, modified: '28 Sep 2026  18:42', size: '1.8 GB' }],
    protection: 'protected',
    reason: '—',
    backupCopy: 'Stored',
    compression: '—',
    // Figma shows "–"; a Protected file always has a verified checksum.
    sha256: '5d0a7c3b91fe...2b47',
    verification: 'Verified',
  },
  {
    kind: 'file',
    name: 'server_logs.txt',
    path: finalProject,
    type: 'TXT',
    size: '26.1 GB',
    modified: '27 Sep 2026  11:20',
    uploadedBy: 'Seann',
    versions: [{ number: 1, modified: '27 Sep 2026  11:20', size: '26.1 GB' }],
    protection: 'protected',
    reason: '—',
    backupCopy: 'Stored',
    compression: '—',
    sha256: 'c41e09b2d7aa...6f03',
    verification: 'Verified',
  },
  {
    kind: 'file',
    name: 'thesis_draft.pdf',
    path: finalProject,
    type: 'PDF',
    size: '120 MB',
    modified: '27 Sep 2026  10:12',
    uploadedBy: 'Seann',
    versions: [
      { number: 1, modified: '18 Sep 2026  09:15', size: '96 MB' },
      { number: 2, modified: '21 Sep 2026  20:47', size: '104 MB' },
      { number: 3, modified: '24 Sep 2026  13:02', size: '112 MB' },
      { number: 4, modified: '27 Sep 2026  10:12', size: '120 MB' },
    ],
    protection: 'pending',
    reason: 'Verification pending',
    backupCopy: 'Stored, compressed',
    compression: '1.40× (120 MB → 86 MB)',
    sha256: '3b9c1f07a2e4...d81e',
    verification: 'Pending',
  },
  {
    kind: 'file',
    name: 'raw_photos.zip',
    path: finalProject,
    type: 'ZIP',
    size: '37.5 GB',
    modified: '26 Sep 2026  16:33',
    uploadedBy: 'Seann',
    versions: [{ number: 1, modified: '26 Sep 2026  16:33', size: '37.5 GB' }],
    protection: 'no-copy',
    reason: 'Backup storage full',
    backupCopy: 'None',
    compression: '—',
    sha256: '—',
    verification: 'Not verified',
  },
]

// Dashboard State A (?state=a): every file has a verified backup copy.
const stateAEntries = initialEntries.map((e): Entry =>
  e.kind === 'file'
    ? {
        ...e,
        protection: 'protected',
        reason: '—',
        backupCopy: 'Stored',
        sha256: e.sha256 === '—' ? '9e17b4c05a2d...7c3f' : e.sha256,
        verification: 'Verified',
      }
    : e,
)

// The folder the Files screen opens in.
export const startFolder = finalProject

// Seann's frames: "0.67 TB / 2.00 TB", 33%. Open the app with ?storage=full
// to see the bar above 85% (92%, as in frame 287:2).
export const storage =
  new URLSearchParams(location.search).get('storage') === 'full'
    ? { usedGb: 1840, capacityGb: 2000 }
    : { usedGb: 666, capacityGb: 2000 } // shows "0.67 TB" and 33%, as drawn

// 666 → "0.67 TB".
export const formatStorage = (gb: number) => `${(gb / 1000).toFixed(2)} TB`

// ---------------------------------------------------------------------------
// In-memory store: every Files action changes this, and the screen re-renders
// through useFiles(). It lives at module level so it survives switching
// screens. ponytail: replaced by API calls once docs/api.md exists.

// failed: the API refused the file; `note` replaces the status text (also for
// a file saved without a verified backup copy).
export type UploadStatus = 'waiting' | 'uploading' | 'uploaded' | 'failed'
export type Upload = { id: number; name: string; bytes: number; url?: string; progress: number; status: UploadStatus; note?: string }

// noSpace: bytes an upload needed when the API answered "not enough space"
// (507 or quota_exceeded); Files then shows the "Not enough space" pop-up.
type State = { entries: Entry[]; uploads: Upload[]; noSpace: number | null }
let state: State = { entries: allProtected ? stateAEntries : initialEntries, uploads: [], noSpace: null }
const listeners = new Set<() => void>()

function set(next: Partial<State>) {
  state = { ...state, ...next }
  listeners.forEach((listener) => listener())
}

export function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export const getState = () => state

export const samePath = (a: string[], b: string[]) => a.join('/') === b.join('/')
export const childPath = (folder: Folder) => [...folder.path, folder.name]

// True when `entry` is `folder` or anything inside it.
function isInside(entry: Entry, folder: Folder) {
  const path = childPath(folder)
  return entry === folder || entry.path.slice(0, path.length).join('/') === path.join('/')
}

// "name.ext" → "name (1).ext", "name (2).ext", … until it is free in `path`.
export function uniqueName(path: string[], name: string, except?: Entry) {
  return freeName(new Set(state.entries.filter((e) => e !== except && samePath(e.path, path)).map((e) => e.name)), name)
}

// The same for a set of names already taken (also used with API listings).
export function freeName(taken: Set<string>, name: string) {
  if (!taken.has(name)) return name
  const dot = name.lastIndexOf('.')
  const [base, ext] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, '']
  for (let n = 1; ; n++) if (!taken.has(`${base} (${n})${ext}`)) return `${base} (${n})${ext}`
}

export function createFolder(path: string[], name: string) {
  const folder: Folder = { kind: 'folder', name: uniqueName(path, name), path, modified: now() }
  set({ entries: [...state.entries, folder] })
  return folder
}

export function renameEntry(entry: Entry, name: string) {
  const newName = uniqueName(entry.path, name, entry)
  const renamed = { ...entry, name: newName }
  const oldPath = entry.kind === 'folder' ? childPath(entry) : null
  set({
    entries: state.entries.map((e) => {
      if (e === entry) return renamed
      // Keep the contents of a renamed folder inside it.
      if (oldPath && entry.kind === 'folder' && isInside(e, entry))
        return { ...e, path: [...entry.path, newName, ...e.path.slice(oldPath.length)] }
      return e
    }),
  })
}

export function moveEntry(entry: Entry, to: string[]) {
  const newName = uniqueName(to, entry.name, entry)
  const oldLength = entry.path.length
  set({
    entries: state.entries.map((e) => {
      if (e === entry) return { ...e, path: to, name: newName }
      if (entry.kind === 'folder' && isInside(e, entry)) return { ...e, path: [...to, newName, ...e.path.slice(oldLength + 1)] }
      return e
    }),
  })
}

// "04" for version 4.
export const versionLabel = (n: number) => String(n).padStart(2, '0')
export const currentVersion = (file: FileEntry) => file.versions[file.versions.length - 1]

// Restore (Bertrand, 2026-10-29): the chosen version is copied as a new,
// current version; the older versions stay. The new version has no verified
// backup copy yet, so the file is Pending verification, never Protected.
export function restoreVersion(file: FileEntry, version: Version) {
  const restored: Version = { ...version, number: currentVersion(file).number + 1, modified: now() }
  const next: FileEntry = {
    ...file,
    size: restored.size,
    modified: restored.modified,
    versions: [...file.versions, restored],
    protection: 'pending',
    reason: 'Verification pending',
    backupCopy: 'Stored',
    compression: '—',
    sha256: '—',
    verification: 'Pending',
  }
  set({ entries: state.entries.map((e) => (e === file ? next : e)) })
}

// The backup copy is kept on backup storage (team decision, 2026-10-08); the
// Recovery screen will list deleted files. ponytail: the mock just drops them.
export function deleteEntry(entry: Entry) {
  set({ entries: state.entries.filter((e) => !(e === entry || (entry.kind === 'folder' && isInside(e, entry)))) })
}

// --- Uploads ---------------------------------------------------------------
// One file at a time; each takes about 2.5 s. A finished file is added to the
// folder as Pending verification: it is never Protected until its backup copy
// is verified.

// Where each upload goes; uploads started later join the running queue.
const uploadTarget = new Map<number, { folder: string[]; user: string; replace: boolean }>()
let timer: ReturnType<typeof setInterval> | undefined
let nextId = 1

// New files join the queue while it runs; once everything is finished the
// tray's list starts again with the new files.
export const queuedWith = (uploads: Upload[]) => (state.uploads.every(finished) ? uploads : [...state.uploads, ...uploads])

export function startUpload(files: { name: string; bytes: number; url?: string }[], folder: string[], user: string, replace: string[]) {
  const added: Upload[] = files.map((f) => ({ ...f, id: nextId++, progress: 0, status: 'waiting' }))
  for (const u of added) uploadTarget.set(u.id, { folder, user, replace: replace.includes(u.name) })
  set({ uploads: queuedWith(added) })
  clearInterval(timer)
  timer = setInterval(tick, 100)
}

function tick() {
  const current = state.uploads.find((u) => !finished(u))
  if (!current) {
    clearInterval(timer)
    return
  }
  const progress = Math.min(100, current.progress + 4)
  const done = progress === 100
  set({
    uploads: state.uploads.map((u) => (u === current ? { ...u, progress, status: done ? 'uploaded' : 'uploading' } : u)),
  })
  if (done) addUploadedFile(current)
}

function addUploadedFile(upload: Upload) {
  const { folder: uploadFolder, user: uploadUser, replace: replacing } = uploadTarget.get(upload.id)!
  const old = state.entries.find((e) => e.kind === 'file' && e.name === upload.name && samePath(e.path, uploadFolder))
  const ext = upload.name.includes('.') ? upload.name.split('.').pop()!.toUpperCase() : 'File'
  // Replace adds a version to the existing file.
  const older = replacing && old?.kind === 'file' ? old.versions : []
  const version: Version = { number: older.length ? older[older.length - 1].number + 1 : 1, modified: now(), size: formatBytes(upload.bytes), url: upload.url }
  const file: FileEntry = {
    kind: 'file',
    name: replacing ? upload.name : uniqueName(uploadFolder, upload.name),
    path: uploadFolder,
    type: ext,
    size: version.size,
    modified: version.modified,
    uploadedBy: uploadUser,
    versions: [...older, version],
    protection: 'pending',
    reason: 'Verification pending',
    backupCopy: 'Stored',
    compression: '—',
    sha256: '—',
    verification: 'Pending',
  }
  const others = replacing ? state.entries.filter((e) => e !== old) : state.entries
  set({ entries: [...others, file] })
}

// Stops the queue. Files that finished stay; the rest are dropped.
export function cancelUpload() {
  clearInterval(timer)
  set({ uploads: state.uploads.filter((u) => u.status === 'uploaded') })
}

export function clearUploads() {
  set({ uploads: [] })
}

export function resetUploadState() {
  clearInterval(timer)
  uploadTarget.clear()
  set({ uploads: [], noSpace: null })
}

// For the API upload queue (src/api.ts), which shows its progress in the same
// dialog and tray as the mock queue.
export function setUploads(uploads: Upload[]) {
  set({ uploads })
}
export function setNoSpace(noSpace: number | null) {
  set({ noSpace })
}
export const nextUploadId = () => nextId++
export function finished(u: Upload) {
  return u.status === 'uploaded' || u.status === 'failed'
}

// --- Formatting -------------------------------------------------------------

const units = ['KB', 'MB', 'GB'] as const

export function formatBytes(bytes: number) {
  // Real backup copies can be a few bytes (a compressed 3 KB text is 102 B), not "0 KB".
  if (bytes > 0 && bytes < 1000) return `${bytes} B`
  let value = bytes / 1000
  let unit = 0
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000
    unit++
  }
  // Figma: "12 KB", "2.4 MB", "48.2 MB", "120 MB".
  return `${unit === 0 ? Math.round(value) : +value.toFixed(1)} ${units[unit]}`
}

// "48.2 GB" → bytes; "—" → 0.
export function parseSize(size: string) {
  const [value, unit] = size.split(' ')
  const power = units.indexOf(unit as (typeof units)[number])
  return power < 0 ? 0 : Number(value) * 1000 ** (power + 1)
}

export function freeBytes() {
  return (storage.capacityGb - storage.usedGb) * 1e9
}

// "29 Sep 2026  14:21" → time in ms, for sorting by Modified; "—" (API folders have no date) → 0.
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export function parseDate(text: string) {
  const [day, month, year, time = '0:0'] = text.split(/\s+/)
  const [hour, minute] = time.split(':')
  return new Date(+year, months.indexOf(month), +day, +hour, +minute).getTime() || 0
}

// Same month names as the mock dates. toLocaleString('en-GB') gives "Sept",
// which broke sorting by Modified for files added in September.
export function formatDate(d: Date) {
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}  ${time}`
}
const now = () => formatDate(new Date())

import { useEffect, useRef, useState, useSyncExternalStore, type DragEvent, type ReactNode } from 'react'
import { LoadingStatus } from '../components/LoadingStatus'
import { cancelApiUpload, getQuota, getSessionGeneration, listFolder, startApiUpload, USE_MOCKS, type Breadcrumb } from '../api'
import { button, Dialog, DialogFooter } from '../components/Dialog'
import { Icon, type IconName } from '../components/icons'
import {
  cancelUpload,
  childPath,
  clearUploads,
  createFolder,
  currentVersion,
  deleteEntry,
  finished,
  formatBytes,
  formatStorage,
  freeBytes,
  freeName,
  getState,
  moveEntry,
  parseSize,
  renameEntry,
  restoreVersion,
  samePath,
  startUpload,
  storage,
  subscribe,
  uniqueName,
  versionLabel,
  type Entry,
  type FileEntry,
  type Folder,
  type Upload,
  type Version,
} from '../mocks/files'

// Pop-ups and the upload tray of the Files screen. Frames: "Bertrand - WIP",
// sections "Files / Overlay assets", "Files / Upload", "Files / Upload tray",
// "Files / Other dialogs". Spec: docs/files-spec.md.

const typeIcon: Record<string, IconName> = { PNG: 'image', TXT: 'text', PDF: 'pdf', ZIP: 'archive' }
export const iconFor = (entry: Entry) => (entry.kind === 'folder' ? 'files' : (typeIcon[entry.type] ?? 'file'))
const iconForName = (name: string) => typeIcon[name.split('.').pop()?.toUpperCase() ?? ''] ?? 'file'

const where = (path: string[]) => `/ ${path.join(' / ')}`
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

type Common = { onClose: () => void; returnFocus?: HTMLElement | null }

// API actions return a promise: the dialog waits, closes on success, or shows
// the backend's message in red in the footer and stays open.
const messageOf = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong. Try again.')
const errorNote = (error: string) => (
  <span role="alert" className="text-symbol-1">
    {error}
  </span>
)
function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function run(action: () => void | Promise<void>, onDone: () => void) {
    setBusy(true)
    setError(null)
    try {
      await action()
      setBusy(false)
      onDone()
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }
  return { busy, error, run }
}

// --- New folder (179:866) and Rename (179:882) -----------------------------

function NameDialog({
  title,
  label,
  initial,
  path,
  action,
  onSubmit,
  mustChange = false,
  ...common
}: Common & {
  title: string
  label: string
  initial: string
  path: string[]
  action: string
  onSubmit: (name: string) => void | Promise<void>
  mustChange?: boolean
}) {
  const [name, setName] = useState(initial)
  const { busy, error, run } = useAction()
  const trimmed = name.trim()
  return (
    <Dialog title={title} width="w-[440px]" {...common}>
      <form
        className="flex flex-col gap-[15px]"
        onSubmit={(e) => {
          e.preventDefault()
          if (trimmed) run(() => onSubmit(trimmed), common.onClose)
        }}
      >
        <label className="flex flex-col gap-[5px]">
          <span className="text-fyp-file-name text-primary">{label}</span>
          <input
            data-autofocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            // Select the name without its extension, like a desktop file manager.
            onFocus={(e) => e.target.setSelectionRange(0, initial.lastIndexOf('.') > 0 ? initial.lastIndexOf('.') : initial.length)}
            className="h-[36px] rounded-[2px] border border-primary bg-transparent px-[10px] text-fyp-body text-primary outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-symbol-2"
          />
        </label>
        <DialogFooter note={error ? errorNote(error) : `In ${where(path)}`}>
          <button type="button" className={button.secondary} onClick={common.onClose}>
            Cancel
          </button>
          {/* Mocks: a name already in use gets " (1)" added (Bertrand, 2026-10-15).
              API: the backend refuses it and its message shows here. */}
          <button type="submit" className={button.primary} disabled={busy || !trimmed || (mustChange && trimmed === initial)}>
            {busy ? (action === 'Create' ? 'Creating…' : 'Renaming…') : action}
          </button>
        </DialogFooter>
      </form>
    </Dialog>
  )
}

// API: `names` are the names in the open folder, `onCreate` calls the backend.
export function NewFolderDialog({
  path,
  names,
  onCreate,
  ...common
}: Common & { path: string[]; names?: string[]; onCreate?: (name: string) => Promise<void> }) {
  return (
    <NameDialog
      title="New folder"
      label="Folder name"
      initial={names ? freeName(new Set(names), 'Untitled folder') : uniqueName(path, 'Untitled folder')}
      path={path}
      action="Create"
      onSubmit={onCreate ?? ((name) => void createFolder(path, name))}
      {...common}
    />
  )
}

export function RenameDialog({ entry, onRename, ...common }: Common & { entry: Entry; onRename?: (name: string) => Promise<void> }) {
  return (
    <NameDialog
      title="Rename"
      label="Name"
      initial={entry.name}
      path={entry.path}
      action="Rename"
      mustChange
      onSubmit={onRename ?? ((name) => renameEntry(entry, name))}
      {...common}
    />
  )
}

// --- Move (179:915) ----------------------------------------------------------
// Opens in the item's own folder (Bertrand, 2026-10-15). Click selects a
// folder, double-click or → opens it, the path above the list goes up.
// Nothing selected means "move into the folder that is open here".

// API (`onMove`): folders are loaded level by level with GET /api/folders/ and
// the move sends the destination folder's ID (null = Home).
export function MoveDialog({ entry, onMove, ...common }: Common & { entry: Entry; onMove?: (folderId: number | null) => Promise<void> }) {
  const { entries } = useSyncExternalStore(subscribe, getState)
  const api = !!onMove
  // API: the folder the item is in (a file's folder, a folder's parent).
  const from = (entry.kind === 'file' ? entry.folderId : entry.parentId) ?? null
  const [path, setPath] = useState(entry.path) // mocks
  const [at, setAt] = useState<number | null>(from) // API
  const [listingResult, setListingResult] = useState<{ at: number | null; listing?: { breadcrumbs: Breadcrumb[]; folders: Folder[] } }>()
  const currentListing = listingResult?.at === at ? listingResult : undefined
  const listing = currentListing?.listing
  const loadingFolders = api && !currentListing
  const [selected, setSelected] = useState<Folder | null>(null)
  const { busy, error, run } = useAction()

  useEffect(() => {
    if (!api) return
    let stale = false
    listFolder(at).then(
      (l) => !stale && setListingResult({ at, listing: { breadcrumbs: l.breadcrumbs, folders: l.entries.filter((e): e is Folder => e.kind === 'folder') } }),
      () => !stale && setListingResult({ at }),
    )
    return () => {
      stale = true
    }
  }, [api, at])

  const crumbs: { id?: number | null; name: string }[] = api
    ? (listing?.breadcrumbs ?? [{ id: null, name: 'Home' }])
    : ['Home', ...path].map((name) => ({ name }))
  const here = api ? crumbs.slice(1).map((c) => c.name) : path
  // A folder is never offered as its own destination; its subfolders cannot be
  // reached either, since the dialog cannot open it.
  const folders = api
    ? (listing?.folders ?? []).filter((f) => !(entry.kind === 'folder' && f.id === entry.id))
    : entries.filter((e): e is Folder => e.kind === 'folder' && samePath(e.path, path) && e !== entry)
  const destination = selected ? childPath(selected) : here
  const destinationId = selected ? (selected.id ?? null) : at
  const blocked = api ? !listing || destinationId === from : samePath(destination, entry.path)
  const isOwnFolder = (folder: Folder) => (api ? folder.id === from : samePath(childPath(folder), entry.path))

  function open(index: number) {
    if (api) setAt(crumbs[index].id ?? null)
    else setPath(path.slice(0, index))
    setSelected(null)
  }
  function enter(folder: Folder) {
    if (api) setAt(folder.id!)
    else setPath(childPath(folder))
    setSelected(null)
  }

  return (
    <Dialog title="Move to" width="w-[520px]" {...common}>
      <div className="flex flex-col gap-[10px]">
        <nav aria-label="Folder path" className="flex gap-[10px] border-b border-border pb-[8px] text-fyp-secondary text-secondary">
          {crumbs.map(({ name }, i) => (
            <span key={i} className="flex gap-[10px]">
              {i > 0 && <span aria-hidden="true">/</span>}
              <button type="button" className="hover-link" onClick={() => open(i)}>
                {name}
              </button>
            </span>
          ))}
        </nav>
        {loadingFolders ? <LoadingStatus>Loading destination folders…</LoadingStatus> : api && !listing && (
          <p role="alert" className="text-fyp-secondary text-secondary">Could not load destination folders.</p>
        )}
        <ul className="scrollbar-fyp max-h-[222px] overflow-y-auto">
          {folders.map((folder) => (
            <li key={folder.name}>
              <button
                type="button"
                aria-pressed={selected === folder}
                onClick={() => setSelected(folder)}
                onDoubleClick={() => enter(folder)}
                onKeyDown={(e) => e.key === 'ArrowRight' && enter(folder)}
                className={`hover-fill flex w-full items-center gap-[10px] border-b border-border px-[10px] py-[8px] text-left ${selected === folder ? 'bg-selected' : ''}`}
              >
                <Icon name="files" className="h-[13.4px] w-[15.2px] shrink-0 text-primary" />
                <span className="min-w-0 flex-1 truncate text-fyp-body text-primary">{folder.name}</span>
                {isOwnFolder(folder) && <span className="text-fyp-secondary text-secondary">current folder</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <DialogFooter note={error ? errorNote(error) : `To ${where(destination)}`}>
        <button type="button" className={button.secondary} onClick={common.onClose}>
          Cancel
        </button>
        <button
          type="button"
          className={button.primary}
          disabled={blocked || busy}
          onClick={() => run(() => (onMove ? onMove(destinationId) : moveEntry(entry, destination)), common.onClose)}
        >
          {busy ? 'Moving…' : 'Move here'}
        </button>
      </DialogFooter>
    </Dialog>
  )
}

// --- Delete (179:899) --------------------------------------------------------
// This dialog is the only place to restore a deleted item. Django checks eligibility.
export function DeleteDialog({
  entry,
  onDelete,
  onRestore,
  ...common
}: Common & { entry: Entry; onDelete?: () => Promise<void>; onRestore?: () => Promise<void> }) {
  const thing = entry.kind === 'folder' ? 'folder' : 'file'
  const restoreLimit = entry.kind === 'folder'
    ? 'You can restore the folder only if none of its deleted files has used its one restore.'
    : 'You can restore a file once, provided its original name and location are still available.'
  const { busy, error, run } = useAction()
  const [deleted, setDeleted] = useState(false)
  const closeConfirmation = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (deleted) closeConfirmation.current?.focus()
  }, [deleted])

  if (deleted && onRestore)
    return (
      <Dialog title={`${thing === 'file' ? 'File' : 'Folder'} deleted`} width="w-[440px]" {...common}>
        <div className="flex flex-col gap-[10px]">
          <p className="text-fyp-body break-words text-primary">“{entry.name}” was deleted.</p>
          <div className="flex flex-col gap-[5px] border-l-[6px] border-symbol-1 bg-selected py-[8px] pr-[10px] pl-[16px] text-primary">
            <p className="text-fyp-body break-words">Restore puts it back in {entry.path.length ? where(entry.path) : 'Home'} with the same name.</p>
            <p className="text-fyp-secondary">Restore it here before closing this dialog.</p>
          </div>
        </div>
        {error && <p className="break-words text-fyp-secondary">{errorNote(error)}</p>}
        <span role="status" className="sr-only">{busy ? 'Restoring…' : ''}</span>
        <DialogFooter>
          <button type="button" ref={closeConfirmation} className={button.secondary} onClick={common.onClose}>
            Close
          </button>
          <button type="button" className={button.primary} disabled={busy} onClick={() => run(onRestore, common.onClose)}>
            {busy ? 'Restoring…' : 'Restore'}
          </button>
        </DialogFooter>
      </Dialog>
    )

  return (
    <Dialog title={`Delete ${thing}`} width="w-[440px]" {...common}>
      <div className="flex flex-col gap-[10px]">
        <p className="text-fyp-body break-words text-primary">Delete “{entry.name}”?</p>
        {onRestore && (
          <div className="flex flex-col gap-[5px] border-l-[6px] border-symbol-1 bg-selected py-[8px] pr-[10px] pl-[16px] text-primary">
            <p className="text-fyp-body">Restore is available from the delete confirmation.</p>
            <p className="text-fyp-secondary">{restoreLimit}</p>
          </div>
        )}
      </div>
      {error && <p className="break-words text-fyp-secondary">{errorNote(error)}</p>}
      <span role="status" className="sr-only">{busy ? 'Deleting…' : ''}</span>
      <DialogFooter>
        <button type="button" className={button.secondary} onClick={common.onClose}>
          Cancel
        </button>
        <button
          type="button"
          className={button.primary}
          disabled={busy}
          onClick={() =>
            onDelete
              ? run(onDelete, () => (onRestore ? setDeleted(true) : common.onClose()))
              : run(() => deleteEntry(entry), common.onClose)
          }
        >
          {busy ? 'Deleting…' : 'Delete'}
        </button>
      </DialogFooter>
    </Dialog>
  )
}

// --- Restore version (no frame yet; Bertrand approved the flow, 2026-10-29) --
// The chosen version is copied as a new current version; older ones stay.

export function RestoreDialog({ file, version, ...common }: Common & { file: FileEntry; version: Version }) {
  const next = versionLabel(currentVersion(file).number + 1)
  return (
    <Dialog title="Restore version" width="w-[480px]" {...common}>
      <div className="flex flex-col gap-[10px]">
        <p className="text-fyp-body text-primary">
          Restore version {versionLabel(version.number)} of “{file.name}”?
        </p>
        <p className="text-fyp-secondary text-secondary">
          It is saved as version {next}, the current version. The other versions are kept. The file is Unprotected
          until the backup copy of version {next} is verified.
        </p>
      </div>
      <DialogFooter>
        <button type="button" className={button.secondary} onClick={common.onClose}>
          Cancel
        </button>
        <button
          type="button"
          data-autofocus
          className={button.primary}
          onClick={() => {
            restoreVersion(file, version)
            common.onClose()
          }}
        >
          Restore
        </button>
      </DialogFooter>
    </Dialog>
  )
}

// --- Download (188:9157 one file, 179:944 several as one ZIP) ---------------
// With `onDownload` (the API) the button downloads and closes, or shows the
// error; without it (mocks) it only closes the dialog.

export function DownloadDialog({ items, onDownload, ...common }: Common & { items: Entry[]; onDownload?: () => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function download() {
    if (!onDownload) return common.onClose()
    setBusy(true)
    setError(null)
    try {
      await onDownload()
      common.onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The download failed.')
      setBusy(false)
    }
  }
  const single = items.length === 1 && items[0].kind === 'file'
  const sizes = items.map((e) => (e.kind === 'file' ? e.size : '—'))
  const total = formatBytes(items.reduce((sum, e) => sum + (e.kind === 'file' ? parseSize(e.size) : 0), 0))
  const allFiles = items.every((e) => e.kind === 'file')
  return (
    <Dialog
      title={single ? 'Download file' : `Download ${plural(items.length, allFiles ? 'file' : 'item')}`}
      width="w-[440px]"
      {...common}
    >
      <div className="flex flex-col gap-[10px]">
        <p className="text-fyp-body text-primary">
          {single ? 'Download the selected file to your computer.' : 'The selected files will be downloaded as one ZIP file.'}
        </p>
        <ul className="scrollbar-fyp max-h-[185px] overflow-y-auto">
          {items.map((entry, i) => (
            <ListRow key={i} icon={iconFor(entry)} name={entry.name}>
              <span className="text-fyp-secondary text-secondary">{sizes[i]}</span>
            </ListRow>
          ))}
        </ul>
      </div>
      <DialogFooter
        note={
          error ? (
            <span role="alert" className="text-symbol-1">
              {error}
            </span>
          ) : single ? (
            `1 file · ${sizes[0]}`
          ) : allFiles ? (
            `${total} in total`
          ) : (
            // A folder's size is unknown (the API sends none), so no total.
            plural(items.length, 'item')
          )
        }
      >
        <button type="button" className={button.secondary} onClick={common.onClose}>
          Cancel
        </button>
        <button type="button" data-autofocus disabled={busy} className={`${button.primary} disabled:cursor-wait`} onClick={download}>
          {busy ? 'Preparing download…' : single ? 'Download' : 'Download ZIP'}
        </button>
      </DialogFooter>
    </Dialog>
  )
}

function ListRow({ icon, name, children }: { icon: IconName; name: string; children?: ReactNode }) {
  return (
    <li className="flex items-center gap-[10px] border-b border-border py-[8px]">
      <span className="flex size-[20px] shrink-0 items-center justify-center text-primary">
        <Icon name={icon} />
      </span>
      <span className="min-w-0 flex-1 truncate text-fyp-body text-primary">{name}</span>
      {children}
    </li>
  )
}

// --- Upload (179:175, 179:850, 179:482, 179:974, 179:990, 179:811) ----------

const protectedNote = 'Files are protected only after a backup copy is verified.'

type Step = { kind: 'pick' } | { kind: 'space'; need: number } | { kind: 'conflict'; index: number }

// "Not enough space" numbers: the mock storage, or the API quota (null: no quota set).
type Space = { free: number; usedText: string; percent: number }
const mockSpace = (): Space => ({
  free: freeBytes(),
  usedText: `${formatStorage(storage.usedGb)} / ${formatStorage(storage.capacityGb)}`,
  percent: (storage.usedGb / storage.capacityGb) * 100,
})
export const quotaSpace = (quota: { used: number; limit: number } | null | undefined): Space =>
  quota
    ? { free: Math.max(0, quota.limit - quota.used), usedText: `${formatBytes(quota.used)} / ${formatBytes(quota.limit)}`, percent: (quota.used / quota.limit) * 100 }
    : { free: 0, usedText: '—', percent: 100 }

// Also opened by Files when the API answers 507 or quota_exceeded during an upload.
export function SpaceDialog({ need, space, ...common }: Common & { need: number; space: Space }) {
  return (
    <Dialog title="Not enough space" width="w-[480px]" {...common}>
      <div className="flex flex-col gap-[10px]">
        <p className="text-fyp-body text-primary">
          These files need {formatBytes(need)}, but only {formatBytes(space.free)} is left in your storage.
        </p>
        <div className="flex flex-col gap-[5px]">
          <div className="flex justify-between text-fyp-secondary text-primary">
            <span>YOUR STORAGE</span>
            <span>{space.usedText}</span>
          </div>
          <div className="h-[10px] bg-secondary" aria-hidden="true">
            <div className="h-full bg-symbol-1" style={{ width: `${Math.min(100, space.percent)}%` }} />
          </div>
        </div>
        <p className="text-fyp-secondary text-secondary">Choose fewer or smaller files, then try again.</p>
      </div>
      <DialogFooter>
        <button type="button" data-autofocus className={button.primary} onClick={common.onClose}>
          OK
        </button>
      </DialogFooter>
    </Dialog>
  )
}

// Pick files, then the space and conflict steps; once the upload starts the
// dialog closes and the progress shows in the upload tray on every screen
// (Bertrand, 2026-11-17: no progress dialog).
// API (`folderId` given; null = Home): before uploading, the quota and the
// folder's current names are read from the backend for the space and conflict
// checks. Replace sends PUT /api/files/{id}/content/, Keep both sends
// conflict_action=keep_both.
function mergeUploadFiles(selected: File[], added: File[]) {
  const byName = new Map(selected.map((file) => [file.name, file]))
  for (const file of added) {
    if (!byName.has(file.name)) byName.set(file.name, file)
  }
  return Array.from(byName.values())
}

export function UploadDialog({
  path,
  user,
  folderId,
  initialFiles,
  onClose,
  returnFocus,
}: {
  path: string[]
  user: string
  folderId?: number | null
  initialFiles: File[]
  onClose: () => void
  returnFocus?: HTMLElement | null
}) {
  const { entries } = useSyncExternalStore(subscribe, getState)
  const api = folderId !== undefined
  const [sessionGeneration] = useState(getSessionGeneration)
  const [files, setFiles] = useState(() => mergeUploadFiles([], initialFiles))
  const [step, setStep] = useState<Step>({ kind: 'pick' })
  const [replace, setReplace] = useState<string[]>([])
  const [space, setSpace] = useState<Space>(mockSpace)
  const [taken, setTaken] = useState<Map<string, Entry>>(new Map()) // API: names in the folder
  const { busy, error, run } = useAction()
  const common = { returnFocus }
  const total = files.reduce((sum, f) => sum + f.size, 0)
  const conflicts = api
    ? files.filter((f) => taken.has(f.name))
    : files.filter((f) => entries.some((e) => e.kind === 'file' && e.name === f.name && samePath(e.path, path)))

  function add(list: FileList | null) {
    if (busy || !list?.length) return
    const added = Array.from(list)
    setFiles((selected) => mergeUploadFiles(selected, added))
  }

  function begin(replaceNames: string[]) {
    if (sessionGeneration !== getSessionGeneration()) return
    if (api)
      startApiUpload(
        files.map((file) => {
          const hit = taken.get(file.name)
          const replacing = !!hit && hit.kind === 'file' && replaceNames.includes(file.name)
          return { file, replaceId: replacing ? hit.id : undefined, keepBoth: !!hit && !replacing }
        }),
        folderId,
      )
    else
      startUpload(
        // Images keep a local URL so the Versions preview can show them.
        files.map((f) => ({ name: f.name, bytes: f.size, url: f.type.startsWith('image/') ? URL.createObjectURL(f) : undefined })),
        path,
        user,
        replaceNames,
      )
    onClose() // the tray shows the progress
  }

  async function upload() {
    let found = conflicts
    if (api) {
      const [quota, listing] = await Promise.all([getQuota(), listFolder(folderId)])
      const names = new Map(listing.entries.map((e) => [e.name, e]))
      setTaken(names)
      found = files.filter((f) => names.has(f.name))
      // No quota set: the backend decides (it answers quota_not_configured or 507).
      if (quota && total > quota.limit - quota.used) {
        setSpace(quotaSpace(quota))
        return setStep({ kind: 'space', need: total })
      }
    } else if (total > freeBytes()) return setStep({ kind: 'space', need: total })
    if (found.length) return setStep({ kind: 'conflict', index: 0 })
    begin([])
  }

  function resolve(keep: 'both' | 'replace', index: number) {
    const names = keep === 'replace' ? [...replace, conflicts[index].name] : replace
    setReplace(names)
    if (index + 1 < conflicts.length) setStep({ kind: 'conflict', index: index + 1 })
    else begin(names)
  }

  if (step.kind === 'space')
    return <SpaceDialog need={step.need} space={space} onClose={() => setStep({ kind: 'pick' })} {...common} />

  if (step.kind === 'conflict') {
    const name = conflicts[step.index].name
    // Cancel goes back to the file list, so the file can be removed there.
    const back = () => setStep({ kind: 'pick' })
    const both = api ? freeName(new Set(taken.keys()), name) : uniqueName(path, name)
    const folderClash = api && taken.get(name)?.kind === 'folder' // a folder cannot be replaced by a file
    return (
      <Dialog title="File already exists" width="w-[480px]" onClose={back} {...common}>
        <div className="flex flex-col gap-[10px]">
          <p className="text-fyp-body text-primary">
            “{name}” already exists in {where(path)}.
          </p>
          <p className="text-fyp-secondary text-secondary">
            Keep both saves the new file as “{both}”. Replace overwrites the current file.
          </p>
        </div>
        <DialogFooter>
          <button type="button" className={button.secondary} onClick={back}>
            Cancel
          </button>
          <button type="button" className={button.secondary} onClick={() => resolve('both', step.index)}>
            Keep both
          </button>
          <button
            type="button"
            data-autofocus
            className={button.primary}
            disabled={folderClash}
            onClick={() => resolve('replace', step.index)}
          >
            Replace
          </button>
        </DialogFooter>
      </Dialog>
    )
  }

  return (
    <Dialog title="Upload files" width="w-[640px]" onClose={onClose} {...common}>
      <DropZone compact={files.length > 0} disabled={busy} onFiles={add} />
      {files.length > 0 && (
        <div className="flex min-h-0 flex-col">
          <ListHeader left={`${plural(files.length, 'file').toUpperCase()} SELECTED`} right={formatBytes(total)} />
          <ul className="scrollbar-fyp max-h-[185px] overflow-y-auto">
            {files.map((f) => (
              <ListRow key={f.name} icon={iconForName(f.name)} name={f.name}>
                <span className="text-fyp-secondary text-secondary">{formatBytes(f.size)}</span>
                <button
                  type="button"
                  aria-label={`Remove ${f.name}`}
                  disabled={busy}
                  onClick={() => setFiles((selected) => selected.filter((x) => x !== f))}
                  className="text-fyp-body text-secondary hover:text-primary"
                >
                  ×
                </button>
              </ListRow>
            ))}
          </ul>
        </div>
      )}
      <DialogFooter note={error ? errorNote(error) : protectedNote}>
        <button type="button" className={button.secondary} onClick={onClose}>
          Cancel
        </button>
        <button type="button" className={button.primary} disabled={busy || !files.length} onClick={() => run(upload, () => {})}>
          {busy ? 'Checking upload…' : files.length ? `Upload ${plural(files.length, 'file')}` : 'Upload'}
        </button>
      </DialogFooter>
    </Dialog>
  )
}

// Drop zone: 588 × 280 empty, 120 once files are chosen; dashed 6/4 FYP/Border
// line, FYP/Selected fill and a FYP/Primary line while files are dragged over.
function DropZone({ compact, disabled, onFiles }: { compact: boolean; disabled: boolean; onFiles: (files: FileList | null) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(0) // number of files being dragged, 0 = none

  function over(e: DragEvent) {
    if (!e.dataTransfer.types.includes('Files')) return
    e.preventDefault()
    e.dataTransfer.dropEffect = disabled ? 'none' : 'copy'
    setDragging(disabled ? 0 : e.dataTransfer.items.length || 1)
  }

  return (
    <div
      onDragEnter={over}
      onDragOver={over}
      onDragLeave={(e) => {
        if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) setDragging(0)
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.types.includes('Files')) return
        e.preventDefault()
        setDragging(0)
        if (!disabled) onFiles(e.dataTransfer.files)
      }}
      // Figma centres the content and lets it overflow the 25 padding when compact.
      // Hover: the drag-over fill and line (Wir, 2026-10-16).
      className={`relative flex shrink-0 flex-col items-center justify-center gap-2 rounded-[2px] px-4 py-3 text-center ${compact ? 'min-h-[120px]' : 'min-h-[280px]'} ${dragging ? 'bg-selected text-primary' : 'text-border'}`}
    >
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full">
        <rect
          x="0.5"
          y="0.5"
          rx="2"
          fill="none"
          stroke="currentColor"
          strokeDasharray="6 4"
          style={{ width: 'calc(100% - 1px)', height: 'calc(100% - 1px)' }}
        />
      </svg>
      {/* Same vector as the New menu's upload icon, at 32 × 32. */}
      <Icon name="uploadFile" className="size-[32px] shrink-0 text-primary" />
      <span className="text-fyp-body text-primary">
        {dragging ? 'Release to add files' : compact ? 'Drop more files here' : 'Drop files here'}
      </span>
      <button
        type="button"
        data-autofocus
        disabled={disabled}
        onClick={() => input.current?.click()}
        className="hover-fill min-h-11 rounded-[2px] border border-nav-line px-3 text-fyp-secondary text-primary focus-visible:outline-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:opacity-60"
      >
        Browse files
      </button>
      <span className="text-fyp-secondary text-secondary">You can select multiple files at once.</span>
      <input
        ref={input}
        type="file"
        multiple
        disabled={disabled}
        hidden
        onChange={(e) => {
          onFiles(e.target.files)
          e.target.value = ''
        }}
      />
    </div>
  )
}

function ListHeader({ left, right }: { left: string; right: string }) {
  return (
    <div className="flex justify-between border-b border-border pb-[8px] text-fyp-secondary">
      <span className="text-primary">{left}</span>
      <span className="text-secondary">{right}</span>
    </div>
  )
}

// Uploading first, then Waiting, then Uploaded (and failed) at the bottom.
const order = { uploading: 0, waiting: 1, uploaded: 2, failed: 2 }
const sortUploads = (uploads: Upload[]) => [...uploads].sort((a, b) => order[a.status] - order[b.status])

function uploadCount(uploads: Upload[]) {
  const done = uploads.filter(finished).length
  const failed = uploads.filter((u) => u.status === 'failed').length
  return done === uploads.length
    ? `${plural(done - failed, 'file').toUpperCase()} UPLOADED${failed ? ` · ${failed} FAILED` : ''}`
    : `UPLOADING ${done + 1} OF ${uploads.length}`
}

// `note` (API) replaces the status: the backend's error, or "Saved · backup not verified".
function UploadRow({ upload, uploadedText, bar }: { upload: Upload; uploadedText: string; bar: string }) {
  const status =
    upload.note ?? (upload.status === 'uploaded' ? uploadedText : upload.status === 'waiting' ? 'Waiting' : `Uploading ${upload.progress}%`)
  const color = upload.status === 'failed' || upload.note ? 'text-symbol-1' : upload.status === 'uploaded' ? 'text-primary' : 'text-secondary'
  return (
    <li className="flex flex-col gap-[5px] border-b border-border py-[8px]">
      <div className="flex items-center gap-[10px]">
        <span className="flex size-[20px] shrink-0 items-center justify-center text-primary">
          <Icon name={iconForName(upload.name)} />
        </span>
        <span className="min-w-0 flex-1 truncate text-fyp-body text-primary">{upload.name}</span>
        <span className={`max-w-[60%] text-right text-fyp-secondary ${color}`}>{status}</span>
      </div>
      <div className="h-[4px] bg-selected" aria-hidden="true">
        <div className={`h-full ${bar}`} style={{ width: `${upload.progress}%` }} />
      </div>
    </li>
  )
}

// --- Upload tray (287:775 open, 291:5604 collapsed, 291:5974 complete) ------
// Rendered by the Shell on every screen as soon as an upload starts (the
// Upload dialog closes right away; Bertrand, 2026-11-17), docked bottom-right
// above the footer. No × while uploading: it can only be collapsed.

export function UploadTray() {
  const { uploads } = useSyncExternalStore(subscribe, getState)
  const [collapsed, setCollapsed] = useState(false)
  if (!uploads.length) return null
  const done = uploads.every(finished)
  // Full width above the bottom nav below 1024.
  const box = 'flex w-full flex-col rounded-[2px] border-t border-border bg-background p-[20px] lg:w-[400px] lg:border-l'

  if (done) {
    // API only: with a failed file or an unverified backup the rows stay, so
    // their messages can still be read (no frame for this case yet).
    const problems = uploads.filter((u) => u.note)
    return (
      <section aria-label="Uploads" className={`${box} gap-[5px]`}>
        <div className="flex items-center justify-between gap-[15px]">
          <h2 className="text-fyp-secondary text-primary">{uploadCount(uploads)}</h2>
          <button type="button" aria-label="Close" onClick={clearUploads} className="hover-dim text-fyp-header text-primary">
            ×
          </button>
        </div>
        {problems.length ? (
          <ul className="scrollbar-tray max-h-[138px] overflow-y-auto">
            {problems.map((u) => (
              <UploadRow key={u.id} upload={u} uploadedText="Uploaded" bar="bg-symbol-1" />
            ))}
          </ul>
        ) : (
          <p className="text-fyp-secondary text-secondary">
            {USE_MOCKS ? 'Backup verification is in progress.' : 'Backup verification complete.'}
          </p>
        )}
      </section>
    )
  }

  return (
    <section aria-label="Uploads" className={`${box} gap-[10px]`}>
      <div className="flex items-center justify-between gap-[15px]">
        <h2 className="text-fyp-secondary text-primary">{uploadCount(uploads)}</h2>
        <button
          type="button"
          aria-label={collapsed ? 'Expand uploads' : 'Collapse uploads'}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed(!collapsed)}
          className="hover-fill flex size-[15px] items-center justify-center text-primary"
        >
          <Icon name="caret" className={collapsed ? 'rotate-180' : undefined} />
        </button>
      </div>
      {!collapsed && (
        <>
          {/* At most three rows (138 high), then it scrolls. */}
          <ul className="scrollbar-tray max-h-[138px] overflow-y-auto">
            {sortUploads(uploads).map((u) => (
              <UploadRow key={u.id} upload={u} uploadedText="Uploaded" bar="bg-symbol-1" />
            ))}
          </ul>
          <div className="flex justify-end">
            <button type="button" className={button.danger} onClick={() => {
                if (USE_MOCKS) cancelUpload()
                else cancelApiUpload()
                clearUploads()
              }}
            >
              Cancel upload
            </button>
          </div>
        </>
      )}
    </section>
  )
}

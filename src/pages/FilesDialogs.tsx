import { useRef, useState, useSyncExternalStore, type DragEvent, type ReactNode } from 'react'
import { button, Dialog, DialogFooter } from '../components/Dialog'
import { Icon, type IconName } from '../components/icons'
import {
  cancelUpload,
  childPath,
  clearUploads,
  createFolder,
  currentVersion,
  deleteEntry,
  formatBytes,
  formatStorage,
  freeBytes,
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
}: Common & { title: string; label: string; initial: string; path: string[]; action: string; onSubmit: (name: string) => void; mustChange?: boolean }) {
  const [name, setName] = useState(initial)
  const trimmed = name.trim()
  return (
    <Dialog title={title} width="w-[440px]" {...common}>
      <form
        className="flex flex-col gap-[15px]"
        onSubmit={(e) => {
          e.preventDefault()
          if (!trimmed) return
          onSubmit(trimmed)
          common.onClose()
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
        <DialogFooter note={`In ${where(path)}`}>
          <button type="button" className={button.secondary} onClick={common.onClose}>
            Cancel
          </button>
          {/* A name already in use gets " (1)" added (Bertrand, 2026-10-15). */}
          <button type="submit" className={button.primary} disabled={!trimmed || (mustChange && trimmed === initial)}>
            {action}
          </button>
        </DialogFooter>
      </form>
    </Dialog>
  )
}

export function NewFolderDialog({ path, ...common }: Common & { path: string[] }) {
  return (
    <NameDialog
      title="New folder"
      label="Folder name"
      initial={uniqueName(path, 'Untitled folder')}
      path={path}
      action="Create"
      onSubmit={(name) => createFolder(path, name)}
      {...common}
    />
  )
}

export function RenameDialog({ entry, ...common }: Common & { entry: Entry }) {
  return (
    <NameDialog
      title="Rename"
      label="Name"
      initial={entry.name}
      path={entry.path}
      action="Rename"
      mustChange
      onSubmit={(name) => renameEntry(entry, name)}
      {...common}
    />
  )
}

// --- Move (179:915) ----------------------------------------------------------
// Opens in the item's own folder (Bertrand, 2026-10-15). Click selects a
// folder, double-click or → opens it, the path above the list goes up.
// Nothing selected means "move into the folder that is open here".

export function MoveDialog({ entry, ...common }: Common & { entry: Entry }) {
  const { entries } = useSyncExternalStore(subscribe, getState)
  const [path, setPath] = useState(entry.path)
  const [selected, setSelected] = useState<Folder | null>(null)
  const folders = entries.filter((e): e is Folder => e.kind === 'folder' && samePath(e.path, path) && e !== entry)
  const destination = selected ? childPath(selected) : path
  const blocked = samePath(destination, entry.path)

  function open(next: string[]) {
    setPath(next)
    setSelected(null)
  }

  return (
    <Dialog title="Move to" width="w-[520px]" {...common}>
      <div className="flex flex-col gap-[10px]">
        <nav aria-label="Folder path" className="flex gap-[10px] border-b border-border pb-[8px] text-fyp-secondary text-secondary">
          {['Home', ...path].map((name, i) => (
            <span key={i} className="flex gap-[10px]">
              {i > 0 && <span aria-hidden="true">/</span>}
              <button type="button" className="hover-link" onClick={() => open(path.slice(0, i))}>
                {name}
              </button>
            </span>
          ))}
        </nav>
        <ul className="scrollbar-fyp max-h-[222px] overflow-y-auto">
          {folders.map((folder) => (
            <li key={folder.name}>
              <button
                type="button"
                aria-pressed={selected === folder}
                onClick={() => setSelected(folder)}
                onDoubleClick={() => open(childPath(folder))}
                onKeyDown={(e) => e.key === 'ArrowRight' && open(childPath(folder))}
                className={`hover-fill flex w-full items-center gap-[10px] border-b border-border px-[10px] py-[8px] text-left ${selected === folder ? 'bg-selected' : ''}`}
              >
                <Icon name="files" className="h-[13.4px] w-[15.2px] shrink-0 text-primary" />
                <span className="min-w-0 flex-1 truncate text-fyp-body text-primary">{folder.name}</span>
                {samePath(childPath(folder), entry.path) && (
                  <span className="text-fyp-secondary text-secondary">current folder</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <DialogFooter note={`To ${where(destination)}`}>
        <button type="button" className={button.secondary} onClick={common.onClose}>
          Cancel
        </button>
        <button
          type="button"
          className={button.primary}
          disabled={blocked}
          onClick={() => {
            moveEntry(entry, destination)
            common.onClose()
          }}
        >
          Move here
        </button>
      </DialogFooter>
    </Dialog>
  )
}

// --- Delete (179:899) --------------------------------------------------------
// Deleting keeps the backup copy, and a file can be restored only once; after
// that restore its backup copy is removed (Bertrand, 2026-10-08 and
// 2026-10-15). A file with no backup copy cannot be restored at all.

export function DeleteDialog({ entry, ...common }: Common & { entry: Entry }) {
  const noBackup = entry.kind === 'file' && entry.protection === 'no-copy'
  const thing = entry.kind === 'folder' ? 'folder' : 'file'
  return (
    <Dialog title={`Delete ${thing}`} width="w-[440px]" {...common}>
      <div className="flex flex-col gap-[10px]">
        <p className="text-fyp-body text-primary">Delete “{entry.name}”?</p>
        <div className="flex flex-col gap-[5px] border-l-[6px] border-symbol-1 bg-selected py-[8px] pr-[10px] pl-[16px] text-primary">
          {noBackup ? (
            <>
              <p className="text-fyp-body">This file has no backup copy.</p>
              <p className="text-fyp-secondary">It cannot be restored after you delete it.</p>
            </>
          ) : (
            <>
              <p className="text-fyp-body">You can restore this {thing} only once.</p>
              <p className="text-fyp-secondary">
                Its backup copy is kept until you restore it. After that, the copy is removed from backup storage.
              </p>
            </>
          )}
        </div>
      </div>
      <DialogFooter>
        <button type="button" className={button.secondary} onClick={common.onClose}>
          Cancel
        </button>
        <button
          type="button"
          className={button.primary}
          onClick={() => {
            deleteEntry(entry)
            common.onClose()
          }}
        >
          Delete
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
          ) : (
            `${total} in total`
          )
        }
      >
        <button type="button" className={button.secondary} onClick={common.onClose}>
          Cancel
        </button>
        <button type="button" data-autofocus disabled={busy} className={`${button.primary} disabled:cursor-wait`} onClick={download}>
          {single ? 'Download' : 'Download ZIP'}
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

type Step = { kind: 'pick' } | { kind: 'space'; need: number } | { kind: 'conflict'; index: number } | { kind: 'progress' }

export function UploadDialog({
  path,
  user,
  onClose,
  returnFocus,
}: {
  path: string[]
  user: string
  // closed while files are still uploading: the tray takes over
  onClose: (stillUploading: boolean) => void
  returnFocus?: HTMLElement | null
}) {
  const { entries, uploads } = useSyncExternalStore(subscribe, getState)
  const [files, setFiles] = useState<File[]>([])
  const [step, setStep] = useState<Step>({ kind: 'pick' })
  const [replace, setReplace] = useState<string[]>([])
  const common = { returnFocus }
  const total = files.reduce((sum, f) => sum + f.size, 0)
  const conflicts = files.filter((f) => entries.some((e) => e.kind === 'file' && e.name === f.name && samePath(e.path, path)))

  function add(list: FileList | null) {
    if (!list) return
    const names = new Set(files.map((f) => f.name))
    setFiles([...files, ...[...list].filter((f) => !names.has(f.name))])
  }

  function begin(replaceNames: string[]) {
    startUpload(
      // Images keep a local URL so the Versions preview can show them (no API yet).
      files.map((f) => ({ name: f.name, bytes: f.size, url: f.type.startsWith('image/') ? URL.createObjectURL(f) : undefined })),
      path,
      user,
      replaceNames,
    )
    setStep({ kind: 'progress' })
  }

  function upload() {
    if (total > freeBytes()) return setStep({ kind: 'space', need: total })
    if (conflicts.length) return setStep({ kind: 'conflict', index: 0 })
    begin([])
  }

  function resolve(keep: 'both' | 'replace', index: number) {
    const names = keep === 'replace' ? [...replace, conflicts[index].name] : replace
    setReplace(names)
    if (index + 1 < conflicts.length) setStep({ kind: 'conflict', index: index + 1 })
    else begin(names)
  }

  if (step.kind === 'space') {
    const used = Math.min(100, (storage.usedGb / storage.capacityGb) * 100)
    return (
      <Dialog title="Not enough space" width="w-[480px]" onClose={() => setStep({ kind: 'pick' })} {...common}>
        <div className="flex flex-col gap-[10px]">
          <p className="text-fyp-body text-primary">
            These files need {formatBytes(step.need)}, but only {formatBytes(freeBytes())} is left in your storage.
          </p>
          <div className="flex flex-col gap-[5px]">
            <div className="flex justify-between text-fyp-secondary text-primary">
              <span>YOUR STORAGE</span>
              <span>
                {formatStorage(storage.usedGb)} / {formatStorage(storage.capacityGb)}
              </span>
            </div>
            <div className="h-[10px] bg-secondary" aria-hidden="true">
              <div className="h-full bg-symbol-1" style={{ width: `${used}%` }} />
            </div>
          </div>
          <p className="text-fyp-secondary text-secondary">Choose fewer or smaller files, then try again.</p>
        </div>
        <DialogFooter>
          <button type="button" data-autofocus className={button.primary} onClick={() => setStep({ kind: 'pick' })}>
            OK
          </button>
        </DialogFooter>
      </Dialog>
    )
  }

  if (step.kind === 'conflict') {
    const name = conflicts[step.index].name
    // Cancel goes back to the file list, so the file can be removed there.
    const back = () => setStep({ kind: 'pick' })
    return (
      <Dialog title="File already exists" width="w-[480px]" onClose={back} {...common}>
        <div className="flex flex-col gap-[10px]">
          <p className="text-fyp-body text-primary">
            “{name}” already exists in {where(path)}.
          </p>
          <p className="text-fyp-secondary text-secondary">
            Keep both saves the new file as “{uniqueName(path, name)}”. Replace overwrites the current file.
          </p>
        </div>
        <DialogFooter>
          <button type="button" className={button.secondary} onClick={back}>
            Cancel
          </button>
          <button type="button" className={button.secondary} onClick={() => resolve('both', step.index)}>
            Keep both
          </button>
          <button type="button" data-autofocus className={button.primary} onClick={() => resolve('replace', step.index)}>
            Replace
          </button>
        </DialogFooter>
      </Dialog>
    )
  }

  if (step.kind === 'progress') {
    const done = uploads.length > 0 && uploads.every((u) => u.status === 'uploaded')
    const finish = () => {
      clearUploads()
      onClose(false)
    }
    return (
      <Dialog title="Upload files" width="w-[640px]" onClose={() => (done ? finish() : onClose(true))} {...common}>
        <div className="flex min-h-0 flex-col">
          <ListHeader left={uploadCount(uploads)} right={formatBytes(total)} />
          <ul className="scrollbar-fyp max-h-[230px] overflow-y-auto">
            {sortUploads(uploads).map((u) => (
              <UploadRow key={u.id} upload={u} uploadedText="Uploaded · backup in progress" bar="bg-primary" />
            ))}
          </ul>
        </div>
        <DialogFooter note="Uploads continue if you close this window.">
          <button
            type="button"
            className={button.danger}
            disabled={done}
            onClick={() => {
              cancelUpload()
              finish()
            }}
          >
            Cancel upload
          </button>
          <button type="button" className={button.primary} disabled={!done} onClick={finish}>
            Done
          </button>
        </DialogFooter>
      </Dialog>
    )
  }

  return (
    <Dialog title="Upload files" width="w-[640px]" onClose={() => onClose(false)} {...common}>
      <DropZone compact={files.length > 0} onFiles={add} />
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
                  onClick={() => setFiles(files.filter((x) => x !== f))}
                  className="text-fyp-body text-secondary hover:text-primary"
                >
                  ×
                </button>
              </ListRow>
            ))}
          </ul>
        </div>
      )}
      <DialogFooter note={protectedNote}>
        <button type="button" className={button.secondary} onClick={() => onClose(false)}>
          Cancel
        </button>
        <button type="button" className={button.primary} disabled={!files.length} onClick={upload}>
          {files.length ? `Upload ${plural(files.length, 'file')}` : 'Upload'}
        </button>
      </DialogFooter>
    </Dialog>
  )
}

// Drop zone: 588 × 280 empty, 120 once files are chosen; dashed 6/4 FYP/Border
// line, FYP/Selected fill and a FYP/Primary line while files are dragged over.
function DropZone({ compact, onFiles }: { compact: boolean; onFiles: (files: FileList | null) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(0) // number of files being dragged, 0 = none

  function over(e: DragEvent) {
    e.preventDefault()
    setDragging(e.dataTransfer.items.length || 1)
  }

  return (
    <button
      type="button"
      data-autofocus
      onClick={() => input.current?.click()}
      onDragEnter={over}
      onDragOver={over}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setDragging(0)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(0)
        onFiles(e.dataTransfer.files)
      }}
      // Figma centres the content and lets it overflow the 25 padding when compact.
      // Hover: the drag-over fill and line (Wir, 2026-10-16).
      className={`relative flex shrink-0 flex-col items-center justify-center gap-[10px] rounded-[2px] px-[25px] hover:bg-selected hover:text-primary ${compact ? 'h-[120px]' : 'h-[280px]'} ${dragging ? 'bg-selected text-primary' : 'text-border'}`}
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
      <span className="text-fyp-secondary text-secondary">
        {dragging ? plural(dragging, 'file') : 'or click to browse your computer'}
      </span>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        onChange={(e) => {
          onFiles(e.target.files)
          e.target.value = ''
        }}
      />
    </button>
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

// Uploading first, then Waiting, then Uploaded at the bottom.
const order = { uploading: 0, waiting: 1, uploaded: 2 }
const sortUploads = (uploads: Upload[]) => [...uploads].sort((a, b) => order[a.status] - order[b.status])

function uploadCount(uploads: Upload[]) {
  const finished = uploads.filter((u) => u.status === 'uploaded').length
  return finished === uploads.length
    ? `${plural(finished, 'file').toUpperCase()} UPLOADED`
    : `UPLOADING ${finished + 1} OF ${uploads.length}`
}

function UploadRow({ upload, uploadedText, bar }: { upload: Upload; uploadedText: string; bar: string }) {
  const status =
    upload.status === 'uploaded' ? uploadedText : upload.status === 'waiting' ? 'Waiting' : `Uploading ${upload.progress}%`
  return (
    <li className="flex flex-col gap-[5px] border-b border-border py-[8px]">
      <div className="flex items-center gap-[10px]">
        <span className="flex size-[20px] shrink-0 items-center justify-center text-primary">
          <Icon name={iconForName(upload.name)} />
        </span>
        <span className="min-w-0 flex-1 truncate text-fyp-body text-primary">{upload.name}</span>
        <span className={`text-fyp-secondary ${upload.status === 'uploaded' ? 'text-primary' : 'text-secondary'}`}>{status}</span>
      </div>
      <div className="h-[4px] bg-selected" aria-hidden="true">
        <div className={`h-full ${bar}`} style={{ width: `${upload.progress}%` }} />
      </div>
    </li>
  )
}

// --- Upload tray (287:775 open, 291:5604 collapsed, 291:5974 complete) ------
// Docked bottom-right above the footer once the progress dialog is closed.
// No × while uploading: it can only be collapsed.

export function UploadTray() {
  const { uploads } = useSyncExternalStore(subscribe, getState)
  const [collapsed, setCollapsed] = useState(false)
  if (!uploads.length) return null
  const done = uploads.every((u) => u.status === 'uploaded')
  // Full width above the bottom nav below 1024.
  const box = 'flex w-full flex-col rounded-[2px] border-t border-border bg-background p-[20px] lg:w-[400px] lg:border-l'

  if (done)
    return (
      <section aria-label="Uploads" className={`${box} gap-[5px]`}>
        <div className="flex items-center justify-between gap-[15px]">
          <h2 className="text-fyp-secondary text-primary">{uploadCount(uploads)}</h2>
          <button type="button" aria-label="Close" onClick={clearUploads} className="hover-dim text-fyp-header text-primary">
            ×
          </button>
        </div>
        <p className="text-fyp-secondary text-secondary">Backup verification is in progress.</p>
      </section>
    )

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
                cancelUpload()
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

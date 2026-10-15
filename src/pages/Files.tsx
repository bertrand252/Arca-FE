import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import { Shell, type Screen } from '../components/Shell'
import { Icon, type IconName } from '../components/icons'
import type { User } from '../mocks/auth'
import { dashboard } from '../mocks/dashboard'
import { getState, samePath, startFolder, storage, subscribe, type Entry, type FileEntry, type Protection } from '../mocks/files'
import {
  DeleteDialog,
  DownloadDialog,
  iconFor,
  MoveDialog,
  NewFolderDialog,
  RenameDialog,
  UploadDialog,
  UploadTray,
} from './FilesDialogs'

// Figma: "Bertrand - WIP", sections "Files / Main screens" (165:2, 99:1093,
// 287:2), "Files / File details", "Files / Action menus", and the overlay
// frames (see FilesDialogs.tsx). Spec: docs/files-spec.md.

const columns = 'grid grid-cols-[17px_minmax(0,1fr)_50px_65px_150px_3px] items-center gap-x-[45px] px-[11.5px]'
const block = 'flex items-center border-b border-border py-[13px]'
// Click areas of the checkbox and "⋮": the full row height, out to the
// table edge and halfway into the next column (45 / 2), so a near-miss does
// not open the file (Bertrand, 2026-10-15). The icons stay where Figma has them.
const checkboxHit = '-ml-[11.5px] flex w-[51px] shrink-0 items-center pl-[11.5px]'
const menuHit = '-mr-[11.5px] flex h-[36px] w-[37px] shrink-0 items-center justify-end pr-[11.5px]'

const dotColor: Record<Protection, string> = {
  protected: 'bg-status-online',
  'no-copy': 'bg-symbol-1',
  pending: 'bg-symbol-2',
}

const keyOf = (e: Entry) => [...e.path, e.name].join('/')
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

type DialogState =
  | { kind: 'new-folder' }
  | { kind: 'rename' | 'move' | 'delete'; entry: Entry }
  | { kind: 'download'; items: Entry[] }

type FilesProps = {
  user: User
  unprotectedOnly: boolean // opened from the Dashboard links
  onLogout: () => void
  onNavigate: (screen: Screen) => void
}

export function Files({ user, unprotectedOnly: initialFilter, onLogout, onNavigate }: FilesProps) {
  const [folder, setFolder] = useState(startFolder)
  const [back, setBack] = useState<string[][]>([])
  const [forward, setForward] = useState<string[][]>([])
  const [unprotectedOnly, setUnprotectedOnly] = useState(initialFilter)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [details, setDetails] = useState<FileEntry | null>(null)
  const [newMenu, setNewMenu] = useState(false)
  const [rowMenu, setRowMenu] = useState<{ entry: Entry; top: number } | null>(null)
  const [dialog, setDialog] = useState<DialogState | null>(null)
  const [uploadOpen, setUploadOpen] = useState(false)
  // The button that opened the current menu; focus returns there after its dialog.
  const opener = useRef<HTMLElement | null>(null)
  const list = useRef<HTMLDivElement>(null)

  const { entries } = useSyncExternalStore(subscribe, getState)
  const allFiles = entries.filter((e): e is FileEntry => e.kind === 'file')
  // Folders first, then files, each in the order they were added.
  const sorted = [...entries.filter((e) => e.kind === 'folder'), ...allFiles]
  const listed: Entry[] = unprotectedOnly
    ? allFiles.filter((f) => f.protection !== 'protected')
    : sorted.filter((e) => samePath(e.path, folder))
  const rows = listed.filter((e) => e.name.toLowerCase().includes(query.trim().toLowerCase()))
  const selectedEntries = rows.filter((e) => selected.has(keyOf(e)))
  const allChecked = rows.length > 0 && rows.every((e) => selected.has(keyOf(e)))

  function open(path: string[], from: 'go' | 'back' | 'forward' = 'go') {
    if (from === 'go') {
      setBack([...back, folder])
      setForward([])
    } else if (from === 'back') {
      setBack(back.slice(0, -1))
      setForward([folder, ...forward])
    } else {
      setForward(forward.slice(1))
      setBack([...back, folder])
    }
    setFolder(path)
    setUnprotectedOnly(false)
    setQuery('')
    setSelected(new Set())
    setDetails(null)
  }

  function toggle(key: string) {
    const next = new Set(selected)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    setSelected(next)
  }

  // Every dialog action changes the list, so selection and Details reset.
  function closeDialog() {
    setDialog(null)
    setSelected(new Set())
    setDetails(null)
  }

  function openRowMenu(entry: Entry, button: HTMLElement) {
    const row = button.closest<HTMLElement>('[role=row]')!
    opener.current = button
    // Right under the row; offsets ignore the page zoom.
    setRowMenu({ entry, top: row.offsetTop + row.offsetHeight - list.current!.scrollTop })
  }

  function rowAction(kind: 'download' | 'rename' | 'move' | 'delete', entry: Entry) {
    setRowMenu(null)
    setDialog(kind === 'download' ? { kind, items: [entry] } : { kind, entry })
  }

  function clickRow(entry: Entry) {
    if (entry.kind === 'folder') return open([...entry.path, entry.name])
    setSelected(new Set([keyOf(entry)]))
    setDetails(entry)
  }

  const used = Math.round((storage.usedGb / storage.capacityGb) * 100)
  const folders = listed.filter((e) => e.kind === 'folder').length
  const files = listed.length - folders
  const red = listed.filter((e) => e.kind === 'file' && e.protection === 'no-copy').length
  const yellow = listed.filter((e) => e.kind === 'file' && e.protection === 'pending').length

  return (
    <Shell
      active="files"
      user={user}
      uptime={dashboard.statusUptime}
      onLogout={onLogout}
      onNavigate={onNavigate}
      fit
      mainLine
      search={<SearchBox value={query} onChange={setQuery} />}
      panel={details && <DetailsPanel file={details} onClose={() => setDetails(null)} />}
      tray={!uploadOpen && <UploadTray />}
    >
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Title */}
        <section className="flex items-end justify-between border-b border-border pb-[15px]">
          <div className="flex flex-col">
            <span className="text-fyp-body text-primary">02</span>
            <h1 className="text-fyp-title text-primary">Files</h1>
            <div className="flex h-[18px] items-center">
              <nav aria-label="History" className="ml-px flex gap-[6px]">
                <NavButton icon="back" label="Back" disabled={!back.length} onClick={() => open(back[back.length - 1], 'back')} />
                <NavButton icon="forward" label="Forward" disabled={!forward.length} onClick={() => open(forward[0], 'forward')} />
                {/* ponytail: the mock never changes; Refresh reloads from the API once it exists. */}
                <NavButton icon="refresh" label="Refresh" onClick={() => {}} />
              </nav>
              <nav aria-label="Breadcrumb" className="ml-[15px] flex items-center gap-[10px] text-fyp-secondary text-secondary">
                {['Home', ...folder].map((name, i) => (
                  <span key={i} className="flex items-center gap-[10px]">
                    {i > 0 && <span aria-hidden="true">/</span>}
                    {i === folder.length && !unprotectedOnly ? (
                      <span aria-current="page">{name}</span>
                    ) : (
                      <button type="button" onClick={() => open(folder.slice(0, i))}>
                        {name}
                      </button>
                    )}
                  </span>
                ))}
              </nav>
            </div>
          </div>
          <div className="flex w-[240px] flex-col gap-[5px] text-fyp-secondary text-primary">
            <span>STORAGE</span>
            <div className="flex justify-between">
              <span>
                {storage.usedGb} GB / {storage.capacityGb} GB
              </span>
              <span>{used}%</span>
            </div>
            <div className="h-[10px] bg-secondary" aria-hidden="true">
              {/* Red above 85% (frame 287:2). */}
              <div className={`h-full ${used > 85 ? 'bg-symbol-1' : 'bg-primary'}`} style={{ width: `${Math.min(used, 100)}%` }} />
            </div>
          </div>
        </section>

        {/* Toolbar (the grid/list toggle was removed on 2026-10-15) */}
        <section className={`${block} gap-[50px]`}>
          <div className="relative">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={newMenu}
              onClick={(e) => {
                opener.current = e.currentTarget
                setNewMenu(!newMenu)
              }}
              className="flex items-center gap-[10px] rounded-[2px] bg-primary px-[10px] py-[8px] text-fyp-secondary text-background"
            >
              <Icon name="plus" />
              New
            </button>
            {newMenu && (
              <Menu onClose={() => setNewMenu(false)} returnFocus={opener.current} className="top-[40px] left-px w-[200px] rounded-[2px]">
                <MenuItem
                  className="h-[49px] border-b border-border px-[15px]"
                  icon={<Icon name="files" className="h-[13.4px] w-[15.2px]" />}
                  onClick={() => {
                    setNewMenu(false)
                    setDialog({ kind: 'new-folder' })
                  }}
                >
                  New folder
                </MenuItem>
                <MenuItem
                  className="h-[48px] px-[15px]"
                  icon={<Icon name="uploadFile" />}
                  onClick={() => {
                    setNewMenu(false)
                    setUploadOpen(true)
                  }}
                >
                  Upload files
                </MenuItem>
              </Menu>
            )}
          </div>
          <button
            type="button"
            disabled={!selectedEntries.length}
            onClick={(e) => {
              opener.current = e.currentTarget
              setDialog({ kind: 'download', items: selectedEntries })
            }}
            className="flex items-center gap-[10px] text-fyp-secondary text-primary disabled:opacity-45"
          >
            <Icon name="download" />
            Download
          </button>
        </section>
        {/* Summary and legend, or the Unprotected filter */}
        <section className={`${block} gap-[10px] text-fyp-secondary text-secondary`}>
          {unprotectedOnly ? (
            <>
              <span className="flex items-center gap-[10px] rounded-[2px] bg-selected px-[10px] py-[8px] text-primary">
                <Dot className="bg-symbol-1" />
                Unprotected
                <button type="button" aria-label="Clear Unprotected filter" onClick={() => setUnprotectedOnly(false)}>
                  ×
                </button>
              </span>
              <span>
                Showing {listed.length} of {plural(allFiles.length, 'file')} ·
              </span>
              <Legend className="bg-symbol-1">{red} no backup copy</Legend>
              <Legend className="bg-symbol-2">{yellow} pending verification</Legend>
            </>
          ) : (
            <>
              <span>
                {listed.length
                  ? [folders && plural(folders, 'folder'), files && plural(files, 'file')].filter(Boolean).join(' · ')
                  : 'Empty folder'}
              </span>
              <Legend className="bg-status-online">Protected</Legend>
              <Legend className="bg-symbol-1">No verified copy</Legend>
              <Legend className="bg-symbol-2">Pending verification</Legend>
            </>
          )}
        </section>

        {/* File list; it scrolls inside Main when it is taller than the window. */}
        <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={list}
          role="table"
          aria-label="Files"
          onScroll={() => setRowMenu(null)}
          className="scrollbar-fyp relative min-h-0 flex-1 overflow-y-auto"
        >
          <div role="row" className={`${columns} sticky top-0 border-b border-border bg-background py-[15px] text-fyp-secondary text-primary`}>
            <span role="columnheader" className="flex h-[20px] items-center">
              <button
                type="button"
                className={`${checkboxHit} h-[50px]`}
                aria-label={allChecked ? 'Clear selection' : 'Select all'}
                onClick={() => setSelected(allChecked ? new Set() : new Set(rows.map(keyOf)))}
              >
                <Icon name={allChecked ? 'checked' : 'checkbox'} className="text-primary" />
              </button>
            </span>
            <span role="columnheader" className="flex items-center gap-[10px]">
              NAME <Icon name="caret" />
            </span>
            <span role="columnheader">TYPE</span>
            <span role="columnheader">SIZE</span>
            <span role="columnheader" className="flex items-center gap-[10px]">
              MODIFIED <Icon name="caret" />
            </span>
            <span role="columnheader" />
          </div>
          {rows.map((entry) => {
            const key = keyOf(entry)
            const isSelected = selected.has(key)
            return (
              <div
                key={key}
                role="row"
                aria-selected={isSelected}
                onClick={() => clickRow(entry)}
                className={`${columns} relative cursor-pointer border-b border-border py-[8px] ${isSelected ? 'bg-selected' : ''}`}
              >
                <span role="cell" className="flex h-[20px] items-center">
                  <button
                    type="button"
                    className={`${checkboxHit} h-[36px]`}
                    aria-label={`Select ${entry.name}`}
                    aria-pressed={isSelected}
                    onClick={(e) => {
                      e.stopPropagation()
                      toggle(key)
                    }}
                  >
                    <Icon name={isSelected ? 'checked' : 'checkbox'} className="text-primary" />
                  </button>
                </span>
                {entry.kind === 'file' && (
                  <Dot className={`pointer-events-none absolute top-[15px] left-[48px] ${dotColor[entry.protection]}`} />
                )}
                <span role="cell" className="flex min-w-0 items-center gap-[25px]">
                  <span className="flex size-[20px] shrink-0 items-center justify-center text-primary">
                    <Icon name={iconFor(entry)} />
                  </span>
                  <span className="truncate text-fyp-body text-primary">{entry.name}</span>
                </span>
                <span role="cell" className="text-fyp-secondary text-secondary">
                  {entry.kind === 'folder' ? 'Folder' : entry.type}
                </span>
                <span role="cell" className="text-fyp-secondary text-secondary">
                  {entry.kind === 'folder' ? '—' : entry.size}
                </span>
                <span role="cell" className="text-fyp-secondary whitespace-pre text-secondary">
                  {entry.modified}
                </span>
                <span role="cell" className="flex h-[20px] items-center justify-end">
                  <button
                    type="button"
                    className={menuHit}
                    aria-label={`Actions for ${entry.name}`}
                    aria-haspopup="menu"
                    aria-expanded={rowMenu?.entry === entry}
                    onClick={(e) => {
                      e.stopPropagation()
                      openRowMenu(entry, e.currentTarget)
                    }}
                  >
                    <Icon name="kebab" className="text-primary" />
                  </button>
                </span>
              </div>
            )
          })}
        </div>
        {rowMenu && (
          <RowMenu
            entry={rowMenu.entry}
            top={rowMenu.top}
            returnFocus={opener.current}
            onClose={() => setRowMenu(null)}
            onAction={(kind) => rowAction(kind, rowMenu.entry)}
          />
        )}
        </div>
      </div>

      {dialog?.kind === 'new-folder' && <NewFolderDialog path={folder} onClose={closeDialog} returnFocus={opener.current} />}
      {dialog?.kind === 'rename' && <RenameDialog entry={dialog.entry} onClose={closeDialog} returnFocus={opener.current} />}
      {dialog?.kind === 'move' && <MoveDialog entry={dialog.entry} onClose={closeDialog} returnFocus={opener.current} />}
      {dialog?.kind === 'delete' && <DeleteDialog entry={dialog.entry} onClose={closeDialog} returnFocus={opener.current} />}
      {dialog?.kind === 'download' && (
        <DownloadDialog items={dialog.items} onClose={() => setDialog(null)} returnFocus={opener.current} />
      )}
      {uploadOpen && (
        <UploadDialog path={folder} user={user.username} onClose={() => setUploadOpen(false)} returnFocus={opener.current} />
      )}

      <p className="flex gap-[26px] text-fyp-secondary text-secondary">
        <span>{plural(rows.length, 'item')}</span>
        {selected.size > 0 && <span>{selected.size} selected</span>}
      </p>
    </Shell>
  )
}

// Popup menu: FYP/Background, 1px FYP/Border, under its button. Closes on
// Escape or a click outside. Frames: New menu 179:1008, row menu 188:12332.
function Menu({
  onClose,
  className,
  style,
  label,
  returnFocus,
  children,
}: {
  onClose: () => void
  className: string
  style?: CSSProperties
  label?: string
  returnFocus?: HTMLElement | null // the button that opened the menu
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[role=menuitem]:not(:disabled)')?.focus()
  }, [])
  return (
    <>
      <div className="fixed inset-0 z-10" onClick={onClose} />
      <div
        ref={ref}
        role="menu"
        aria-label={label}
        onKeyDown={(e) => {
          if (e.key !== 'Escape') return
          onClose()
          returnFocus?.focus()
        }}
        style={style}
        className={`absolute z-20 flex flex-col border border-border bg-background ${className}`}
      >
        {children}
      </div>
    </>
  )
}

function MenuItem({
  icon,
  className = '',
  danger = false,
  disabled,
  onClick,
  children,
}: {
  icon: ReactNode
  className?: string
  danger?: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={onClick}
      className={`flex items-center gap-[10px] text-left text-fyp-secondary disabled:opacity-45 ${danger ? 'text-symbol-1' : 'text-primary'} ${className}`}
    >
      <span className="flex size-[15px] shrink-0 items-center justify-center">{icon}</span>
      {children}
    </button>
  )
}

// Row "⋮" menu (188:12332): 196 wide, padding 12 / 16, under the row and 8
// from its right edge. Folders get the same items (Bertrand, 2026-10-15).
function RowMenu({
  entry,
  top,
  returnFocus,
  onClose,
  onAction,
}: {
  entry: Entry
  top: number
  returnFocus: HTMLElement | null
  onClose: () => void
  onAction: (kind: 'download' | 'rename' | 'move' | 'delete') => void
}) {
  return (
    <Menu onClose={onClose} returnFocus={returnFocus} style={{ top }} className="right-[8px] w-[196px] px-[16px] py-[12px]" label={`Actions for ${entry.name}`}>
      <MenuItem className="h-[32px]" icon={<Icon name="download" />} onClick={() => onAction('download')}>
        Download
      </MenuItem>
      {/* The Versions screen is not built yet. */}
      <MenuItem className="h-[32px]" icon={<Icon name="versions" className="size-[15px]" />} disabled onClick={() => {}}>
        View Versions
      </MenuItem>
      <MenuItem className="h-[32px]" icon={<Icon name="rename" />} onClick={() => onAction('rename')}>
        Rename
      </MenuItem>
      <MenuItem className="h-[32px]" icon={<Icon name="move" />} onClick={() => onAction('move')}>
        Move
      </MenuItem>
      <MenuItem
        className="h-[40px] border-t border-border"
        danger
        icon={
          // Figma draws the trash on a FYP/Symbol_1 square (188:12348).
          <span className="flex size-[15px] bg-symbol-1 text-primary">
            <Icon name="trash" />
          </span>
        }
        onClick={() => onAction('delete')}
      >
        Delete
      </MenuItem>
    </Menu>
  )
}

function SearchBox({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="flex h-[36px] w-[641.2px] items-center gap-[14.2px] rounded-[2px] border border-border px-[10px] focus-within:outline-2 focus-within:outline-symbol-2">
      <Icon name="search" className="text-primary" />
      <input
        type="search"
        aria-label="Search files"
        placeholder="Search files, folders, or keywords..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-w-0 flex-1 bg-transparent text-fyp-body text-primary outline-none placeholder:text-secondary"
      />
    </label>
  )
}

function NavButton({ icon, label, disabled, onClick }: { icon: IconName; label: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="relative size-[24px] border border-nav-line text-nav-ink disabled:opacity-30"
    >
      <Icon name={icon} className="absolute -inset-px" />
    </button>
  )
}

function Dot({ className }: { className: string }) {
  return <span aria-hidden="true" className={`size-[8px] shrink-0 rounded-full ${className}`} />
}

function Legend({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className="flex items-center gap-[10px]">
      <Dot className={className} />
      {children}
    </span>
  )
}

function DetailsPanel({ file, onClose }: { file: FileEntry; onClose: () => void }) {
  const section = 'flex flex-col gap-[5px] border-b border-border pb-[15px]'
  return (
    <aside aria-label="Details" className="flex w-[296px] shrink-0 flex-col gap-[10px] overflow-y-auto px-[25px] py-[15px]">
      <div className="flex justify-between border-b border-border pb-[15px]">
        <div className="flex min-w-0 flex-col gap-[5px]">
          <span className="flex size-[32px] items-center justify-center text-symbol-1">
            {/* Same vectors as the row icons at 1.6× (Figma 24 × 30.4). */}
            <Icon name={file.type === 'PDF' ? 'pdf' : 'file'} className="h-[30.4px] w-[24px]" />
          </span>
          <h2 className="truncate text-fyp-file-name text-primary">{file.name}</h2>
          <span className="text-fyp-secondary text-secondary">{file.type} File</span>
        </div>
        <button type="button" aria-label="Close details" onClick={onClose} className="self-start text-fyp-body text-primary">
          ×
        </button>
      </div>
      <dl className={section}>
        <Field label="LOCATION">/ {file.path.join(' / ')}</Field>
        <Field label="SIZE">{file.size}</Field>
        <Field label="MODIFIED" mono>
          {file.modified}
        </Field>
        <Field label="UPLOADED BY">{file.uploadedBy}</Field>
        <Field label="VERSION" mono>
          {file.version}
        </Field>
      </dl>
      <dl className={section}>
        <Field label="PROTECTION">
          <span className="flex items-center gap-[10px]">
            <Dot className={dotColor[file.protection]} />
            {/* Only a verified backup copy counts as Protected. */}
            {file.protection === 'protected' ? 'Protected' : 'Unprotected'}
          </span>
        </Field>
        <Field label="REASON">{file.reason}</Field>
        <Field label="BACKUP COPY">{file.backupCopy}</Field>
        <Field label="COMPRESSION">{file.compression}</Field>
        <Field label="SHA-256" mono>
          {file.sha256}
        </Field>
        <Field label="VERIFICATION">{file.verification}</Field>
      </dl>
    </aside>
  )
}

function Field({ label, mono = false, children }: { label: string; mono?: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-[5px]">
      <dt className="text-fyp-secondary text-secondary">{label}</dt>
      <dd className={`whitespace-pre text-primary ${mono ? 'text-fyp-metadata' : 'text-fyp-secondary'}`}>{children}</dd>
    </div>
  )
}

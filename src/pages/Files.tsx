import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { FileListMessage, type FileListMessageKind } from '../components/FileListMessage'
import { LoadingStatus } from '../components/LoadingStatus'
import { RequestError } from '../components/RequestError'
import { Menu, MenuItem } from '../components/Menu'
import { Shell, type Screen } from '../components/Shell'
import { Icon, type IconName } from '../components/icons'
import {
  createFolder,
  deleteFile,
  deleteFolder,
  downloadFile,
  downloadZip,
  fileDownloadUrl,
  getFile,
  getQuota,
  getVersions,
  listFiles,
  listFolder,
  moveFile,
  moveFolder,
  onFilesChanged,
  renameFile,
  renameFolder,
  restoreFile,
  restoreFolder,
  USE_MOCKS,
  type User,
} from '../api'
import { dashboard } from '../mocks/dashboard'
import {
  currentVersion,
  formatBytes,
  formatStorage,
  getState,
  parseDate,
  parseSize,
  samePath,
  setNoSpace,
  startFolder,
  storage,
  subscribe,
  versionLabel,
  type Entry,
  type FileEntry,
  type Protection,
  type Version,
} from '../mocks/files'
import { VersionsView } from './FileVersions'
import {
  DeleteDialog,
  DownloadDialog,
  iconFor,
  MoveDialog,
  NewFolderDialog,
  quotaSpace,
  RenameDialog,
  SpaceDialog,
  UploadDialog,
} from './FilesDialogs'

// Figma: Seann's "Main Page", section "Website" (Files 278:2673, 261:1853,
// 253:25817; Sort 280:3079; row menu 275:1885), followed since 2026-10-29.
// Details, dialogs and the upload tray are from "Bertrand - WIP" (see
// FilesDialogs.tsx). Spec: docs/files-spec.md.

// Rows 37 high, padding 8 / 11.5, gap 48: checkbox 17, NAME (230 with the
// Details panel open), TYPE 50, SIZE 65, MODIFIED 140, "⋮" 35.
// Below 768 (phones): checkbox, file information, and a row actions button.
// 768–1023 (portrait tablets): every column, 24 apart instead of 48.
const columns =
  'grid grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-x-1 md:grid-cols-[17px_minmax(0,1fr)_50px_65px_140px_35px] md:px-[11.5px]'
const headerColumns =
  'grid grid-cols-[17px_minmax(0,1fr)_55px] items-center md:grid-cols-[17px_minmax(0,1fr)_50px_65px_140px_55px]'
const laptopColumns = 'md:max-lg:gap-x-6 lg:max-[1281px]:gap-x-5 min-[1281px]:gap-x-[48px]'
const narrowDetailsColumns = 'md:max-lg:grid-cols-[17px_minmax(0,1fr)_120px_44px] lg:max-[1281px]:grid-cols-[17px_minmax(0,1fr)_136px_44px] md:max-[1281px]:gap-x-3 min-[1281px]:gap-x-[48px]'
const wideOnly = 'hidden md:block' // TYPE, SIZE, MODIFIED cells
// Click areas of the checkbox and "⋮": the full row height, out to the
// table edge and halfway into the next column (48 / 2), so a near-miss does
// nothing (Bertrand, 2026-10-15). The icons stay where Figma has them.
const checkboxHit = 'group -ml-[11.5px] flex w-[40.5px] shrink-0 items-center pl-[11.5px] lg:w-[52.5px]'
// Hover (Wir, 2026-10-16; not drawn yet): the box fills with FYP/Selected.
const checkboxIcon = 'rounded-[2px] text-primary group-hover:bg-selected'
const menuHit = '-mr-[11.5px] -ml-[12px] flex h-11 w-[58.5px] shrink-0 items-center justify-end pr-[11.5px] lg:-ml-[24px] lg:w-[70.5px]'
// Toolbar buttons (261:1853): padding 4 / 6, radius 2, icon gap 10,
// FYP/Selected on hover (as drawn in 253:25817).
const toolButton = 'hover-fill flex items-center gap-[10px] rounded-[2px] px-[6px] py-[4px] text-fyp-secondary text-primary'
const touchTool = 'flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-[3px] px-2 text-fyp-secondary font-medium hover-fill'
const touchOutline = 'max-lg:min-h-11 max-lg:rounded-[3px] max-lg:border max-lg:border-nav-line max-lg:bg-transparent max-lg:px-[10px] max-lg:text-primary'

const dotColor: Record<Protection, string> = {
  protected: 'bg-status-online',
  'no-copy': 'bg-symbol-1',
  pending: 'bg-symbol-2',
}
const protectionLabel: Record<Protection, string> = {
  protected: 'Protected',
  'no-copy': 'No verified copy',
  pending: 'Pending verification',
}

const keyOf = (e: Entry) => [...e.path, e.name].join('/')
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

// Sort (Seann, 280:3079). "New to old" is each key's natural order: Name and
// Type A to Z, Size largest first, Modified newest first; "Old to new" is the
// reverse. Folders stay above files, and have no type or size, so those keys
// order folders by name.
type SortKey = 'name' | 'type' | 'size' | 'modified'
const sortKeys: { key: SortKey; label: string }[] = [
  { key: 'name', label: 'Name' },
  { key: 'type', label: 'Type' },
  { key: 'size', label: 'Size' },
  { key: 'modified', label: 'Modified' },
]
const byName = (a: Entry, b: Entry) => a.name.localeCompare(b.name, 'en', { numeric: true })
const compare: Record<SortKey, (a: Entry, b: Entry) => number> = {
  name: byName,
  type: (a, b) => (a.kind === 'file' && b.kind === 'file' ? a.type.localeCompare(b.type) : 0) || byName(a, b),
  size: (a, b) => (a.kind === 'file' && b.kind === 'file' ? parseSize(b.size) - parseSize(a.size) : 0) || byName(a, b),
  modified: (a, b) => parseDate(b.modified) - parseDate(a.modified) || byName(a, b),
}
const protectionFilters: { key: Protection; label: string; dot: string }[] = [
  { key: 'protected', label: 'Protected', dot: 'bg-status-online' },
  { key: 'pending', label: 'Pending', dot: 'bg-symbol-2' },
  { key: 'no-copy', label: 'Unprotected', dot: 'bg-symbol-1' },
]

type RowAction = 'download' | 'versions' | 'rename' | 'move' | 'delete'

type DialogState =
  | { kind: 'new-folder' }
  | { kind: 'rename' | 'move' | 'delete'; entry: Entry }
  | { kind: 'download'; items: Entry[] }

type FilesProps = {
  user: User
  unprotectedOnly: boolean // opened from the Dashboard links
  uploadOnOpen: boolean // opened from the Dashboard's top-bar upload icon
  onLogout: () => Promise<void>
  onNavigate: (screen: Screen) => void
}

// The API's order for files: name / date sorting runs on the backend; Type and
// Size sort the loaded folder in the frontend (null here).
function apiOrdering(sortBy: SortKey, newFirst: boolean) {
  if (sortBy === 'name') return newFirst ? 'name' : '-name'
  if (sortBy === 'modified') return newFirst ? '-modified_at' : 'modified_at'
  return null
}

// Files screen data from the API (VITE_USE_MOCKS=false); does nothing on mocks.
// Folders are opened by path in the screen, so the IDs seen in breadcrumbs and
// folder rows are kept by path ("Documents/University" → 5; "" is root).
function useApiListing(folder: string[], query: string, unprotectedOnly: boolean, ordering: string | null) {
  const ids = useRef(new Map<string, number | null>([['', null]]))
  const [result, setResult] = useState<
    { key: string; tick: number; entries: Entry[]; error?: never } | { key: string; tick: number; entries?: never; error: string } | null
  >(null)
  const search = query.trim()
  const key = JSON.stringify([folder, search, unprotectedOnly, ordering])
  const current = result?.key === key ? result : null
  const [quotaResult, setQuotaResult] = useState<{ tick: number; quota?: { used: number; limit: number } | null }>()
  const [tick, setTick] = useState(0) // Refresh

  useEffect(() => {
    if (USE_MOCKS) return
    let stale = false
    const timer = setTimeout(async () => {
      try {
        const folderId = ids.current.get(folder.join('/')) ?? null
        const files = (unprotected: boolean) =>
          listFiles({ folderId, search, ordering: ordering ?? 'name', unprotected })
        let next: Entry[]
        if (search) next = await files(unprotectedOnly) // every folder, files only
        // Opened from the Dashboard: unprotected files from every folder, no folders.
        else if (unprotectedOnly)
          next = await listFiles({ folderId: null, search: '', ordering: ordering ?? 'name', unprotected: true, allFolders: true })
        else {
          const listing = await listFolder(folderId)
          if (stale) return
          listing.breadcrumbs.slice(1).forEach((b, i, all) => ids.current.set(all.slice(0, i + 1).map((c) => c.name).join('/'), b.id))
          for (const e of listing.entries) if (e.kind === 'folder') ids.current.set([...e.path, e.name].join('/'), e.id!)
          next = listing.entries
          // /api/folders/ is always by name A to Z and has no filter.
          if (ordering && ordering !== 'name') next = [...next.filter((e) => e.kind === 'folder'), ...(await files(false))]
        }
        if (!stale) setResult({ key, tick, entries: next })
      } catch (e) {
        if (!stale) setResult({ key, tick, error: e instanceof Error ? e.message : 'Could not load this folder.' })
      }
    }, search ? 250 : 0) // wait for typing to pause
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [folder, search, unprotectedOnly, ordering, tick, key])

  useEffect(() => {
    if (USE_MOCKS) return
    let active = true
    getQuota().then(
      (quota) => { if (active) setQuotaResult({ tick, quota }) },
      () => { if (active) setQuotaResult({ tick }) },
    )
    return () => { active = false }
  }, [tick])

  // Reload after every create / rename / move / delete / restore / upload.
  useEffect(() => onFilesChanged(() => setTick((t) => t + 1)), [])

  return {
    entries: current?.entries,
    error: current?.error,
    loading: !USE_MOCKS && current === null,
    refreshing: !USE_MOCKS && !!current?.entries && current.tick !== tick,
    quota: quotaResult?.quota,
    quotaLoading: !USE_MOCKS && quotaResult?.tick !== tick,
    tick,
    folderId: ids.current.get(folder.join('/')) ?? null, // the open folder (null = root)
    refresh: () => setTick((t) => t + 1),
    retry: () => {
      setResult(null)
      setTick((t) => t + 1)
    },
  }
}

export function Files({ user, unprotectedOnly: initialFilter, uploadOnOpen, onLogout, onNavigate }: FilesProps) {
  const [folder, setFolder] = useState(USE_MOCKS ? startFolder : [])
  const [back, setBack] = useState<string[][]>([])
  const [forward, setForward] = useState<string[][]>([])
  const [unprotectedOnly, setUnprotectedOnly] = useState(initialFilter)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  // Keys, not entries: an action (e.g. Restore) replaces the entry in the store.
  const [detailsKey, setDetailsKey] = useState<string | null>(null)
  const [versionsKey, setVersionsKey] = useState<string | null>(null) // FILES / VERSIONS is open
  const [sortBy, setSortBy] = useState<SortKey>('name')
  const [newFirst, setNewFirst] = useState(true)
  const [shown, setShown] = useState<Set<Protection>>(new Set()) // Protection filter; empty = all
  const [sortMenu, setSortMenu] = useState<'toolbar' | 'table' | null>(null)
  const [newMenu, setNewMenu] = useState(false)
  const [rowMenu, setRowMenu] = useState<{ entry: Entry; top: number } | null>(null)
  const [dialog, setDialog] = useState<DialogState | null>(null)
  const [uploadOpen, setUploadOpen] = useState(uploadOnOpen)
  const [droppedFiles, setDroppedFiles] = useState<File[]>([])
  const [draggingFiles, setDraggingFiles] = useState(false)
  // The button that opened the current menu; focus returns there after its dialog.
  const opener = useRef<HTMLElement | null>(null)
  const list = useRef<HTMLDivElement>(null)
  const newButton = useRef<HTMLButtonElement>(null)
  const detailsButton = useRef<HTMLButtonElement>(null)

  const store = useSyncExternalStore(subscribe, getState)
  const ordering = apiOrdering(sortBy, newFirst)
  const remote = useApiListing(folder, query, unprotectedOnly, ordering)
  const entries = USE_MOCKS ? store.entries : (remote.entries ?? [])
  const allFiles = entries.filter((e): e is FileEntry => e.kind === 'file')
  const detailsEntry = allFiles.find((f) => keyOf(f) === detailsKey) ?? null
  const versionsEntry = allFiles.find((f) => keyOf(f) === versionsKey) ?? null

  // API: the Details panel and FILES / VERSIONS load their own data.
  const [apiDetails, setApiDetails] = useState<{ id: number; tick: number; file?: FileEntry } | null>(null)
  const [apiVersions, setApiVersions] = useState<{ id: number; tick: number; versions?: Version[] } | null>(null)
  const [detailsAttempt, setDetailsAttempt] = useState(0)
  const [versionsAttempt, setVersionsAttempt] = useState(0)
  const detailsId = USE_MOCKS ? undefined : detailsEntry?.id
  const versionsId = USE_MOCKS ? undefined : versionsEntry?.id
  useEffect(() => {
    if (detailsId === undefined) return
    let stale = false
    getFile(detailsId).then(
      (file) => !stale && setApiDetails({ id: detailsId, tick: remote.tick, file }),
      () => !stale && setApiDetails({ id: detailsId, tick: remote.tick }),
    )
    return () => {
      stale = true
    }
  }, [detailsId, remote.tick, detailsAttempt])
  useEffect(() => {
    if (versionsId === undefined || !versionsEntry) return
    let stale = false
    getVersions(versionsEntry).then(
      (versions) => !stale && setApiVersions({ id: versionsId, tick: remote.tick, versions }),
      () => !stale && setApiVersions({ id: versionsId, tick: remote.tick }),
    )
    return () => {
      stale = true
    }
  }, [versionsId, remote.tick, versionsAttempt]) // not versionsEntry: a new object every render
  // Keep the file name and panel width while more details load.
  const detailsResult = apiDetails?.id === detailsId && apiDetails?.tick === remote.tick ? apiDetails : null
  const details = detailsResult?.file ?? detailsEntry
  const detailsLoading = detailsId !== undefined && !detailsResult
  const versionsResult = apiVersions?.id === versionsId && apiVersions?.tick === remote.tick ? apiVersions : null
  const versionsFile = USE_MOCKS
    ? versionsEntry
    : versionsEntry && versionsResult?.versions?.length
      ? { ...versionsEntry, versions: versionsResult.versions }
      : null

  const order = (a: Entry, b: Entry) => (newFirst ? 1 : -1) * compare[sortBy](a, b)
  // API: files stay in the backend's name / date order.
  const keepOrder = !USE_MOCKS && ordering !== null
  const sorted = [...entries.filter((e) => e.kind === 'folder').sort(order), ...(keepOrder ? allFiles : allFiles.sort(order))]
  // API answers are already for this folder, the search, or the Unprotected filter.
  const listed: Entry[] = unprotectedOnly
    ? sorted.filter((e) => e.kind === 'file' && e.protection !== 'protected')
    : USE_MOCKS
      ? sorted.filter((e) => samePath(e.path, folder))
      : sorted
  // The Protection filter shows matching files only, no folders (280:3079).
  const rows = listed.filter(
    (e) => e.name.toLowerCase().includes(query.trim().toLowerCase()) && (!shown.size || (e.kind === 'file' && shown.has(e.protection))),
  )
  const emptyState: FileListMessageKind | null =
    remote.loading || rows.length
      ? null
      : remote.error
        ? 'error'
        : shown.size && listed.some((entry) => entry.name.toLowerCase().includes(query.trim().toLowerCase()))
          ? 'filtered'
          : query.trim()
            ? 'search'
            : unprotectedOnly
              ? 'protected'
              : 'empty'
  const selectedEntries = rows.filter((e) => selected.has(keyOf(e)))
  const allChecked = rows.length > 0 && rows.every((e) => selected.has(keyOf(e)))
  // One file: a plain link (streams to disk). Several items, or a folder
  // (with everything inside): one ZIP.
  async function download(items: Entry[]) {
    const ids = (kind: Entry['kind']) => items.filter((e) => e.kind === kind).map((e) => e.id!)
    const [one] = items
    if (items.length === 1 && one.kind === 'file') await downloadFile(fileDownloadUrl(one.id!), parseSize(one.size))
    else await downloadZip(ids('file'), ids('folder'))
  }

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
    setRowMenu(null)
    setFolder(path)
    setUnprotectedOnly(false)
    setQuery('')
    setSelected(new Set())
    setDetailsKey(null)
    setVersionsKey(null)
  }

  // NAME / MODIFIED headers: a new key starts at "New to old", the same key flips the order.
  function sortColumn(key: SortKey) {
    setNewFirst(key === sortBy ? !newFirst : true)
    setSortBy(key)
  }

  function toggleShown(key: Protection) {
    const next = new Set(shown)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    setShown(next)
  }

  // Checkboxes drive Details (Bertrand, 2026-11-17; Seann's frames have no
  // multi-select case): Details shows the file checked last that is still
  // checked, and closes when no file is checked. A Set keeps insertion order,
  // so its last file is the one checked last.
  function select(next: Set<string>) {
    setSelected(next)
    const last = [...next].reverse().find((key) => allFiles.some((f) => keyOf(f) === key))
    if (!last) setDetailsKey(null)
    // On phones and tablets, selecting a row leaves the current layout in place.
    else if (detailsKey || matchMedia('(min-width: 1024px)').matches) setDetailsKey(last)
  }

  function toggle(key: string) {
    const next = new Set(selected)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    select(next)
  }

  // Every dialog action changes the list, so selection and Details reset.
  function closeDialog() {
    setDialog(null)
    setSelected(new Set())
    setDetailsKey(null)
    if (opener.current?.matches('[data-selection-action]') && matchMedia('(width < 1024px)').matches) {
      requestAnimationFrame(() => newButton.current?.focus())
    }
  }

  function clearSelectionFromToolbar() {
    select(new Set())
    requestAnimationFrame(() => newButton.current?.focus())
  }

  function openRowMenu(entry: Entry, button: HTMLElement) {
    const row = button.closest<HTMLElement>('[role=row]')!
    opener.current = button
    // Align the menu with the top of the centered 22px action circle.
    setRowMenu({ entry, top: row.offsetTop + (row.offsetHeight - 22) / 2 - list.current!.scrollTop })
  }

  function rowAction(kind: RowAction, entry: Entry) {
    setRowMenu(null)
    if (kind === 'versions') {
      // FILES / VERSIONS keeps Details open on desktop (328:3).
      setApiVersions(null)
      setVersionsKey(keyOf(entry))
      setDetailsKey(matchMedia('(min-width: 1024px)').matches ? keyOf(entry) : null)
      setSelected(new Set())
    } else setDialog(kind === 'download' ? { kind, items: [entry] } : { kind, entry })
  }

  function clickRow(entry: Entry, button: HTMLButtonElement) {
    if (entry.kind === 'folder') return open([...entry.path, entry.name])
    detailsButton.current = button
    setSelected(new Set([keyOf(entry)]))
    setDetailsKey(keyOf(entry))
  }

  const single = selectedEntries.length === 1 ? selectedEntries[0] : null
  // Storage bar: mocks in TB as drawn; the API's quota in bytes (GET /api/me/quota/).
  const quota = remote.quota
  const used = USE_MOCKS
    ? Math.round((storage.usedGb / storage.capacityGb) * 100)
    : quota
      ? Math.round((quota.used / quota.limit) * 100)
      : 0
  const storageText = USE_MOCKS
    ? `${formatStorage(storage.usedGb)} / ${formatStorage(storage.capacityGb)}`
    : quota
      ? `${formatBytes(quota.used)} / ${formatBytes(quota.limit)}`
      : quota === null
        ? 'No quota set'
        : '—'
  const folders = listed.filter((e) => e.kind === 'folder').length
  const files = listed.length - folders
  const red = listed.filter((e) => e.kind === 'file' && e.protection === 'no-copy').length
  const yellow = listed.filter((e) => e.kind === 'file' && e.protection === 'pending').length
  const hasSelection = selectedEntries.length > 0
  const narrowDetails = !!details && !versionsEntry
  const secondaryColumn = narrowDetails ? 'hidden min-[1281px]:block' : wideOnly
  const responsiveColumns = narrowDetails ? narrowDetailsColumns : laptopColumns
  const sortLabel = sortKeys.find(({ key }) => key === sortBy)?.label
  const sortPopup = sortMenu && (
    <SortMenu
      inToolbar={sortMenu === 'toolbar'}
      sortBy={sortBy}
      newFirst={newFirst}
      shown={shown}
      returnFocus={opener.current}
      onClose={() => setSortMenu(null)}
      onSortBy={setSortBy}
      onNewFirst={setNewFirst}
      onToggleShown={toggleShown}
    />
  )
  const storageMeter = (mobile: boolean) => (
    <>
      {remote.quotaLoading ? <LoadingStatus>Loading storage quota…</LoadingStatus> : (
        <>
          <div className={mobile ? 'flex flex-wrap justify-between gap-x-2 font-mono text-xs' : 'flex justify-between'}>
            {mobile && <span className="text-primary">STORAGE</span>}
            <span>{storageText}</span>
            {!mobile && (USE_MOCKS || quota) && <span>{used}%</span>}
          </div>
          <div className={mobile ? 'h-[5px] rounded-xs bg-border' : 'h-[10px] bg-secondary'} aria-hidden="true">
            <div className={`h-full ${used > 85 ? 'bg-symbol-1' : 'bg-primary'}`} style={{ width: `${Math.min(used, 100)}%` }} />
          </div>
        </>
      )}
    </>
  )

  return (
    <Shell
      active="files"
      user={user}
      uptime={dashboard.statusUptime}
      onLogout={onLogout}
      onNavigate={onNavigate} // App remounts Files in its default state, also from FILES / VERSIONS
      onUpload={() => setUploadOpen(true)}
      padY="lg:py-[22px]"
      fit
      mainLine
      compactFiles={!versionsEntry}
      mobileFilesToolbar={!versionsEntry}
      search={
        <SearchBox
          compact={!versionsEntry}
          value={query}
          onChange={(value) => {
            setQuery(value)
            setVersionsKey(null) // the results are in the file list, not on FILES / VERSIONS
          }}
        />
      }
      panel={details && <DetailsPanel file={details} compact={narrowDetails} loading={detailsLoading} failed={!!detailsResult && !detailsResult.file} onRetry={() => {
        setApiDetails(null)
        setDetailsAttempt((attempt) => attempt + 1)
      }} onClose={() => {
        setApiDetails(null)
        setDetailsKey(null)
        if (detailsButton.current?.isConnected) detailsButton.current.focus()
      }} />}
    >
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Title; "FILES / VERSIONS" while the Versions sub-page is open (328:3). */}
        {/* 101 high, padding bottom 16; the nav row is 23 high with the buttons 33 apart. */}
        <section className="flex flex-col gap-[16px] border-b border-border pb-[16px] md:flex-row md:items-end md:justify-between">
          <div className="flex min-w-0 flex-col">
            <span className={`text-fyp-body text-primary ${!versionsEntry ? 'hidden md:block' : ''}`}>02</span>
            <div className="flex items-center justify-between gap-2">
              <h1 className={`text-fyp-title text-primary ${!versionsEntry ? 'max-md:text-[36px] max-md:normal-case' : ''}`}>{versionsEntry ? 'Files / Versions' : 'Files'}</h1>
              {!versionsEntry && (
                <button
                  type="button"
                  aria-label="Upload files"
                  className="hover-dim flex min-h-11 items-center gap-2 rounded-[3px] bg-primary px-3 text-fyp-secondary font-medium text-background md:hidden"
                  onClick={(e) => {
                    opener.current = e.currentTarget
                    setUploadOpen(true)
                  }}
                >
                  <Icon name="upload" />
                  Upload
                </button>
              )}
            </div>
            <div className={`flex min-h-[23px] items-start justify-between gap-y-[6px] pt-2 md:flex-wrap md:items-center md:justify-start md:pt-0 ${folder.length > 1 ? 'max-md:flex-wrap' : ''}`}>
              <nav aria-label="History" className="flex shrink-0 gap-[2px] max-md:order-2 max-md:ml-auto md:gap-[9px]">
                {/* On FILES / VERSIONS, Back returns to the file list. */}
                <NavButton
                  icon="back"
                  label="Back"
                  disabled={!versionsEntry && !back.length}
                  onClick={() => (versionsEntry ? setVersionsKey(null) : open(back[back.length - 1], 'back'))}
                />
                <NavButton icon="forward" label="Forward" disabled={!!versionsEntry || !forward.length} onClick={() => open(forward[0], 'forward')} />
                {/* Reloads the folder, quota and open Details from the API; the mock never changes. */}
                <NavButton icon="refresh" label="Refresh" onClick={remote.refresh} />
              </nav>
              <nav aria-label="Breadcrumb" className={`flex min-w-0 flex-wrap items-center gap-x-2 text-fyp-secondary text-secondary md:ml-[9px] md:gap-[10px] ${folder.length > 1 ? 'max-md:w-full' : ''}`}>
                {['Home', ...folder].map((name, i) => (
                  <span key={i} className="flex min-h-11 min-w-0 items-center gap-2 md:min-h-0 md:gap-[10px]">
                    {i > 0 && <span aria-hidden="true">/</span>}
                    {i === folder.length && !unprotectedOnly && !versionsFile ? (
                      <span aria-current="page" className="max-md:[overflow-wrap:anywhere]">{name}</span>
                    ) : (
                      <button type="button" className="hover-link max-md:min-h-11 max-md:min-w-11 max-md:text-left max-md:[overflow-wrap:anywhere]" onClick={() => open(folder.slice(0, i))}>
                        {name}
                      </button>
                    )}
                  </span>
                ))}
              </nav>
            </div>
          </div>
          <div className={`w-full shrink-0 flex-col gap-[5px] text-fyp-secondary text-primary md:w-[240px] ${versionsEntry ? 'flex' : 'hidden md:flex'} ${narrowDetails ? 'md:max-[1281px]:w-[156px]' : ''}`}>
            <span>STORAGE</span>
            {storageMeter(false)}
          </div>
        </section>

        {versionsFile ? (
          <VersionsView file={versionsFile} />
        ) : versionsEntry ? (
          <div className="py-4">
            {!versionsResult ? <LoadingStatus>Loading version history…</LoadingStatus> : versionsResult.versions ? (
              <p className="text-fyp-secondary text-secondary">No versions found.</p>
            ) : (
              <RequestError message="Couldn’t load this file’s version history." onRetry={() => {
                setApiVersions(null)
                setVersionsAttempt((attempt) => attempt + 1)
              }} />
            )}
          </div>
        ) : (
        <>
        {/* Toolbar (261:1853): New, Download (only with a selection), Move, Delete; 61 high, gap 50. */}
        <section className="relative flex flex-wrap items-center gap-1 py-3 md:border-b md:border-border md:py-[13px] lg:static lg:flex-nowrap lg:max-[1281px]:gap-5 min-[1281px]:gap-[50px]">
          {hasSelection && (
            <div className="mr-auto flex items-center gap-1 lg:hidden">
              <button type="button" aria-label="Clear selection" className={`${touchTool} text-primary`} onClick={clearSelectionFromToolbar}>
                <Icon name="close" />
              </button>
              <span className="text-fyp-secondary font-medium text-primary">{selectedEntries.length} selected</span>
            </div>
          )}
          <div className={`relative ${hasSelection ? 'hidden lg:block' : ''}`}>
            <button
              ref={newButton}
              type="button"
              aria-haspopup="menu"
              aria-expanded={newMenu}
              onClick={(e) => {
                opener.current = e.currentTarget
                setNewMenu(!newMenu)
              }}
              className={`hover-dim flex items-center gap-[10px] rounded-[2px] bg-primary px-[10px] py-[8px] text-fyp-secondary text-background max-lg:hover:bg-selected ${touchOutline}`}
            >
              <Icon name="plus" />
              New
            </button>
            {newMenu && (
              <Menu onClose={() => setNewMenu(false)} returnFocus={opener.current} className="top-full left-px w-[200px] rounded-[2px] lg:top-[40px]">
                <MenuItem
                  className="hover-fill h-[49px] border-b border-border px-[15px]"
                  icon={<Icon name="files" className="h-[13.4px] w-[15.2px]" />}
                  onClick={() => {
                    setNewMenu(false)
                    setDialog({ kind: 'new-folder' })
                  }}
                >
                  New folder
                </MenuItem>
                <MenuItem
                  className="hover-fill h-[48px] px-[15px]"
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
          {!hasSelection && (
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={sortMenu === 'toolbar'}
              className={`${touchTool} ml-auto text-primary lg:hidden`}
              onClick={(e) => {
                opener.current = e.currentTarget
                setSortMenu(sortMenu === 'toolbar' ? null : 'toolbar')
              }}
            >
              <Icon name="sort" />
              Sort: {sortLabel}
            </button>
          )}
          {sortMenu === 'toolbar' && <div className="lg:hidden">{sortPopup}</div>}
          {hasSelection && (
            <button
              type="button"
              onClick={(e) => {
                opener.current = e.currentTarget
                setDialog({ kind: 'download', items: selectedEntries })
              }}
              className={`${toolButton} max-lg:min-h-11 max-lg:min-w-11 max-lg:justify-center`}
            >
              <Icon name="download" />
              <span className="sr-only md:not-sr-only">Download</span>
            </button>
          )}
          {/* Move and Delete act on one selected item; Figma never dims them. */}
          <button
            type="button"
            data-selection-action
            disabled={!single}
            onClick={(e) => {
              opener.current = e.currentTarget
              if (single) setDialog({ kind: 'move', entry: single })
            }}
            className={`${toolButton} ${touchOutline} max-lg:disabled:opacity-45 ${hasSelection ? '' : 'hidden lg:flex'}`}
          >
            <Icon name="moveFolder" />
            <span>Move</span>
          </button>
          <button
            type="button"
            data-selection-action
            disabled={!single}
            onClick={(e) => {
              opener.current = e.currentTarget
              if (single) setDialog({ kind: 'delete', entry: single })
            }}
            className={`${toolButton} max-lg:min-h-11 max-lg:px-2 max-lg:text-symbol-1 max-lg:disabled:opacity-45 ${hasSelection ? '' : 'hidden lg:flex'}`}
          >
            <Icon name="trashFill" />
            <span>Delete</span>
          </button>
        </section>

        {remote.refreshing && <div className="py-2"><LoadingStatus>Refreshing files…</LoadingStatus></div>}
        <span role="status" className="sr-only">{remote.loading ? 'Loading files…' : ''}</span>
        {/* File list; it scrolls inside Main when it is taller than the window. */}
        <div
          role="table"
          aria-label="Files"
          aria-busy={remote.loading}
          onDragOver={(event) => {
            if (!event.dataTransfer.types.includes('Files')) return
            event.preventDefault()
            event.dataTransfer.dropEffect = remote.loading || remote.error ? 'none' : 'copy'
            setDraggingFiles(!remote.loading && !remote.error)
          }}
          onDragLeave={(event) => {
            if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
              setDraggingFiles(false)
            }
          }}
          onDrop={(event) => {
            if (!event.dataTransfer.types.includes('Files')) return
            event.preventDefault()
            setDraggingFiles(false)
            const files = Array.from(event.dataTransfer.files)
            if (remote.loading || remote.error || !files.length) return
            setDroppedFiles(files)
            setUploadOpen(true)
          }}
          className="relative flex min-h-0 flex-1 flex-col"
        >
          {draggingFiles && !remote.loading && !remote.error && (
            <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center border-2 border-dashed border-primary bg-background/95 p-4 text-center text-fyp-body text-primary">
              Drop files to add them to the upload
            </div>
          )}
          {/* Header (278:2750): 51 high, padding 15 / 7 / 15 / 12, gap 48, the full
              816 width; NAME takes 230 like the rows, SORT sits in a 55 column. */}
          <div role="row" className={`${headerColumns} ${responsiveColumns} border-b border-border py-[15px] pr-[7px] pl-[12px] text-fyp-secondary text-primary max-md:hidden`}>
            <span role="columnheader" className="flex h-[20px] items-center">
              <button
                type="button"
                className={`${checkboxHit} h-[50px]`}
                aria-label={allChecked ? 'Clear selection' : 'Select all'}
                disabled={!rows.length}
                onClick={() => select(allChecked ? new Set() : new Set(rows.map(keyOf)))}
              >
                <Icon name={allChecked ? 'checked' : 'checkbox'} className={checkboxIcon} />
              </button>
            </span>
            <SortHeader label="NAME" active={sortBy === 'name'} newFirst={newFirst} onClick={() => sortColumn('name')} />
            <span role="columnheader" className={secondaryColumn} aria-sort={sortBy === 'type' ? (newFirst ? 'ascending' : 'descending') : undefined}>
              TYPE
            </span>
            <span role="columnheader" className={secondaryColumn} aria-sort={sortBy === 'size' ? (newFirst ? 'descending' : 'ascending') : undefined}>
              SIZE
            </span>
            <SortHeader
              label="MODIFIED"
              className="hidden md:flex"
              active={sortBy === 'modified'}
              newFirst={newFirst}
              onClick={() => sortColumn('modified')}
            />
            {/* SORT (280:3079): 68 × 23, FYP/Selected, radius 3, padding 7, right edge 1 from the table's. */}
            <span role="columnheader" className="flex h-[20px] items-center justify-end">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={sortMenu === 'table'}
                onClick={(e) => {
                  opener.current = e.currentTarget
                  setSortMenu(sortMenu === 'table' ? null : 'table')
                }}
                // FYP/Selected at 76% (278:2673), full while open (280:3079) or hovered.
                className={`-mr-[6px] hidden h-[23px] shrink-0 items-center gap-[5px] rounded-[3px] px-[7px] text-fyp-secondary text-primary hover:bg-selected lg:flex ${sortMenu === 'table' ? 'bg-selected' : 'bg-selected/76'}`}
              >
                <Icon name="sort" />
                SORT
              </button>
            </span>
          </div>
          {/* Rows are 800 wide: 3 apart from the 13-wide scrollbar, whose space
              is always kept, as drawn (278:2770). It scrolls inside Main. */}
          <div
            ref={list}
            role="rowgroup"
            onScroll={() => setRowMenu(null)}
            className="scrollbar-fyp min-h-0 flex-1 max-md:border-t max-md:border-border md:overflow-y-auto md:pr-[3px] md:[scrollbar-gutter:stable]"
          >
          {remote.loading && (
            <div role="row">
              <div role="cell" aria-colspan={6} className="px-4 pt-4 pb-2">
                <p className="mb-3 text-fyp-secondary text-secondary">Loading files…</p>
                {[72, 48, 60].map((width) => (
                  <div key={width} aria-hidden="true" className="border-b border-border py-3">
                    <div className="h-2 rounded-sm bg-selected" style={{ width: `${width}%` }} />
                  </div>
                ))}
              </div>
            </div>
          )}
          {emptyState && (
            <FileListMessage
              kind={emptyState}
              error={remote.error}
              onUpload={(button) => {
                opener.current = button
                setUploadOpen(true)
              }}
              onClearSearch={() => setQuery('')}
              onClearFilter={() => setShown(new Set())}
              onClearUnprotected={() => setUnprotectedOnly(false)}
              onRetry={remote.retry}
            />
          )}
          {rows.map((entry) => {
            const key = keyOf(entry)
            const isSelected = selected.has(key)
            return (
              // The whole NAME column (icon, name, and the empty space up to TYPE)
              // opens a folder or shows a file's details, and the row turns
              // FYP/Selected while it is hovered (Bertrand, 2026-10-30). The
              // checkbox, TYPE / SIZE / MODIFIED and "⋮" stay outside it, as Wir
              // asked on 2026-10-16.
              <div
                key={key}
                role="row"
                aria-selected={isSelected}
                className={`${columns} ${responsiveColumns} relative border-b border-border py-3 [@media(hover:hover)]:has-[[data-open]:hover]:bg-selected ${isSelected ? 'max-[1281px]:bg-selected' : ''}`}
              >
                <span role="cell" className="flex h-[20px] items-center">
                  <button
                    type="button"
                    className={`${checkboxHit} h-11 max-md:m-0 max-md:w-11 max-md:justify-center max-md:p-0`}
                    aria-label={`Select ${entry.name}`}
                    aria-pressed={isSelected}
                    onClick={() => toggle(key)}
                  >
                    <Icon name={isSelected ? 'checked' : 'checkbox'} className={checkboxIcon} />
                  </button>
                </span>
                {entry.kind === 'file' && (
                  <Dot
                    className={`pointer-events-none absolute top-1/2 -translate-y-1/2 max-md:hidden min-[1281px]:left-[48px] ${narrowDetails ? 'md:max-[1281px]:left-[30px]' : 'md:max-[1281px]:left-[36.5px]'} ${dotColor[entry.protection]}`}
                  />
                )}
                <span role="cell" className="flex min-w-0">
                  <button
                    type="button"
                    data-open
                    onClick={(event) => clickRow(entry, event.currentTarget)}
                    className={`group/name -my-3 flex w-full min-w-0 items-center gap-2 py-3 text-left max-md:min-h-11 ${narrowDetails ? 'min-[1281px]:gap-[25px]' : 'md:gap-[25px]'}`}
                  >
                    <span className="flex size-[20px] shrink-0 items-center justify-center text-primary">
                      <Icon name={iconFor(entry)} />
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className={`text-fyp-body text-primary group-hover/name:underline max-md:line-clamp-2 max-md:font-medium max-md:[overflow-wrap:anywhere] md:truncate ${narrowDetails ? 'md:max-[1281px]:line-clamp-2 md:max-[1281px]:whitespace-normal md:max-[1281px]:[overflow-wrap:anywhere]' : ''}`}>{entry.name}</span>
                      {/* Unprotected filter and search list files from every folder:
                          their folder goes under the name (no Figma frame yet). */}
                      {(unprotectedOnly || query.trim()) && (
                        <span className="truncate text-fyp-secondary text-secondary">/ {entry.path.join(' / ')}</span>
                      )}
                      <span className="text-[13px] leading-[18px] text-secondary md:hidden">
                        {entry.kind === 'folder' ? 'Folder' : [entry.type, entry.size, entry.modified]
                          .filter((value) => value && value !== '—').join(' · ')}
                      </span>
                      {narrowDetails && (
                        <span className="hidden text-[13px] leading-[18px] text-secondary md:max-[1281px]:block">
                          {entry.kind === 'folder' ? 'Folder' : [entry.type, entry.size].filter(Boolean).join(' · ')}
                        </span>
                      )}
                      {entry.kind === 'file' && (
                        <span className="mt-0.5 flex items-center gap-1.5 text-xs text-secondary md:hidden">
                          <Dot className={dotColor[entry.protection]} />
                          {protectionLabel[entry.protection]}
                        </span>
                      )}
                    </span>
                  </button>
                </span>
                <span role="cell" className={`${secondaryColumn} text-fyp-secondary text-secondary`}>
                  {entry.kind === 'folder' ? 'Folder' : entry.type}
                </span>
                <span role="cell" className={`${secondaryColumn} text-fyp-secondary text-secondary`}>
                  {entry.kind === 'folder' ? '—' : entry.size}
                </span>
                <span role="cell" className={`${wideOnly} text-fyp-secondary whitespace-pre text-secondary`}>
                  {entry.modified}
                </span>
                <span role="cell" className="flex h-[20px] items-center justify-end">
                  <button
                    type="button"
                    className={`${menuHit} group max-md:m-0 max-md:w-11 max-md:justify-center max-md:p-0 lg:max-[1281px]:-ml-2`}
                    aria-label={`Actions for ${entry.name}`}
                    aria-haspopup="menu"
                    aria-expanded={rowMenu?.entry === entry}
                    onClick={(e) => openRowMenu(entry, e.currentTarget)}
                  >
                    {/* 22 × 22 FYP/Selected circle while the menu is open (275:1994), also on hover. */}
                    <span
                      className={`flex size-[22px] items-center justify-center rounded-full text-primary group-hover:bg-selected md:-mr-[9.5px] ${rowMenu?.entry === entry ? 'bg-selected' : ''}`}
                    >
                      <Icon name="kebab" />
                    </span>
                  </button>
                </span>
              </div>
            )
          })}
        </div>
        {rowMenu && rows.includes(rowMenu.entry) && (
          <RowMenu
            entry={rowMenu.entry}
            top={rowMenu.top}
            returnFocus={opener.current}
            onClose={() => setRowMenu(null)}
            onAction={(kind) => rowAction(kind, rowMenu.entry)}
          />
        )}
        {sortMenu === 'table' && <div className="hidden lg:contents">{sortPopup}</div>}
        </div>
        </>
        )}
      </div>

      {/* API: the dialogs call the backend; the list reloads through onFilesChanged. */}
      {dialog?.kind === 'new-folder' && (
        <NewFolderDialog
          path={folder}
          names={USE_MOCKS ? undefined : entries.map((e) => e.name)}
          onCreate={USE_MOCKS ? undefined : (name) => createFolder(name, remote.folderId)}
          onClose={closeDialog}
          returnFocus={opener.current}
        />
      )}
      {dialog?.kind === 'rename' && (
        <RenameDialog
          entry={dialog.entry}
          onRename={
            USE_MOCKS ? undefined : (name) => (dialog.entry.kind === 'folder' ? renameFolder : renameFile)(dialog.entry.id!, name)
          }
          onClose={closeDialog}
          returnFocus={opener.current}
        />
      )}
      {dialog?.kind === 'move' && (
        <MoveDialog
          entry={dialog.entry}
          onMove={
            USE_MOCKS ? undefined : (folderId) => (dialog.entry.kind === 'folder' ? moveFolder : moveFile)(dialog.entry.id!, folderId)
          }
          onClose={closeDialog}
          returnFocus={opener.current}
        />
      )}
      {dialog?.kind === 'delete' && (
        <DeleteDialog
          entry={dialog.entry}
          onDelete={USE_MOCKS ? undefined : () => (dialog.entry.kind === 'folder' ? deleteFolder : deleteFile)(dialog.entry.id!)}
          onRestore={USE_MOCKS ? undefined : () => (dialog.entry.kind === 'folder' ? restoreFolder : restoreFile)(dialog.entry.id!)}
          onClose={closeDialog}
          returnFocus={opener.current}
        />
      )}
      {store.noSpace !== null && (
        <SpaceDialog need={store.noSpace} space={quotaSpace(remote.quota)} onClose={() => setNoSpace(null)} />
      )}
      {dialog?.kind === 'download' && (
        <DownloadDialog
          items={dialog.items}
          onDownload={USE_MOCKS ? undefined : () => download(dialog.items)}
          onClose={() => setDialog(null)}
          returnFocus={opener.current}
        />
      )}
      {uploadOpen && (
        <UploadDialog
          path={folder}
          user={user.username}
          folderId={USE_MOCKS ? undefined : remote.folderId}
          initialFiles={droppedFiles}
          onClose={() => {
            setUploadOpen(false)
            setDroppedFiles([])
          }}
          returnFocus={opener.current}
        />
      )}

      {/* Summary and legend at the bottom of Main (278:2891): 44 high, padding
          13 / 0, gap 20. With the Dashboard's Unprotected filter, the chip and
          counts take its place (no Seann frame yet). FILES / VERSIONS has none (328:3). */}
      {!versionsEntry && (
        <section className="flex flex-wrap items-center gap-x-[20px] gap-y-[8px] py-[13px] text-fyp-secondary text-secondary">
          {unprotectedOnly ? (
            <>
              <span className="-my-[8px] flex items-center gap-[10px] rounded-[2px] bg-selected px-[10px] py-[8px] text-primary">
                <Dot className="bg-symbol-1" />
                Unprotected
                <button type="button" aria-label="Clear Unprotected filter" className="hover-dim" onClick={() => setUnprotectedOnly(false)}>
                  ×
                </button>
              </span>
              {!remote.loading && !remote.error && (
                <span>Showing {rows.length} of {plural(allFiles.length, 'file')} ·</span>
              )}
              <Legend className="bg-symbol-1">{red} no backup copy</Legend>
              <Legend className="bg-symbol-2">{yellow} pending verification</Legend>
            </>
          ) : (
            <>
              {listed.length > 0 && (
                <span>{[folders && plural(folders, 'folder'), files && plural(files, 'file')].filter(Boolean).join(' · ')}</span>
              )}
              <Legend className="bg-status-online">Protected</Legend>
              <Legend className="bg-symbol-1">No verified copy</Legend>
              <Legend className="bg-symbol-2">Pending verification</Legend>
            </>
          )}
        </section>
      )}
      {!versionsEntry && (
        <section aria-label="Personal storage" className="mt-auto flex flex-col gap-2 border-t border-border pt-3 text-secondary md:hidden">
          {storageMeter(true)}
        </section>
      )}
    </Shell>
  )
}

// NAME / MODIFIED header: the caret points down for "New to old" and up for
// "Old to new" on the column that is sorted.
function SortHeader({
  label,
  className = 'flex',
  active,
  newFirst,
  onClick,
}: {
  label: string
  className?: string
  active: boolean
  newFirst: boolean
  onClick: () => void
}) {
  const ascending = label === 'NAME' ? newFirst : !newFirst
  return (
    <span role="columnheader" aria-sort={active ? (ascending ? 'ascending' : 'descending') : undefined} className={className}>
      <button type="button" onClick={onClick} className="hover-link flex items-center gap-[10px]">
        {label}
        <Icon name="caret" className={active && !newFirst ? 'rotate-180' : undefined} />
      </button>
    </span>
  )
}

// Sort menu (280:3363): 196 wide, padding 12 / 16, 3 under the SORT button and
// 6 in from its right edge. Rows 32 high; group labels in raw Space Grotesk
// 10 / 400 (no FYP style), with a 1px FYP/Border line above the 2nd and 3rd.
// The menu stays open so several choices can be made; Escape or a click
// outside closes it.
function SortMenu({
  inToolbar,
  sortBy,
  newFirst,
  shown,
  returnFocus,
  onClose,
  onSortBy,
  onNewFirst,
  onToggleShown,
}: {
  inToolbar: boolean
  sortBy: SortKey
  newFirst: boolean
  shown: Set<Protection>
  returnFocus: HTMLElement | null
  onClose: () => void
  onSortBy: (key: SortKey) => void
  onNewFirst: (newFirst: boolean) => void
  onToggleShown: (key: Protection) => void
}) {
  const label = 'flex h-[32px] items-center font-sans text-[10px] leading-[13px] font-normal text-primary'
  return (
    <Menu onClose={onClose} returnFocus={returnFocus} label="Sort" className={`${inToolbar ? 'top-full right-0' : 'top-[38px] right-[7px]'} w-[196px] px-[16px] py-[12px] shadow-menu`}>
      {/* Figma labels both of the first two groups "Sort by". */}
      <span className={label}>Sort by</span>
      {sortKeys.map(({ key, label }) => (
        <SortItem key={key} role="menuitemradio" checked={sortBy === key} onClick={() => onSortBy(key)}>
          {label}
        </SortItem>
      ))}
      <span className={`${label} border-t border-border`}>Sort by</span>
      <SortItem role="menuitemradio" checked={newFirst} onClick={() => onNewFirst(true)}>
        New to old
      </SortItem>
      <SortItem role="menuitemradio" checked={!newFirst} onClick={() => onNewFirst(false)}>
        Old to new
      </SortItem>
      <span className={`${label} border-t border-border`}>Protection</span>
      {protectionFilters.map(({ key, label, dot }) => (
        <SortItem key={key} role="menuitemcheckbox" checked={shown.has(key)} onClick={() => onToggleShown(key)}>
          <Dot className={dot} />
          {label}
        </SortItem>
      ))}
    </Menu>
  )
}

// A 20 × 20 box with the check when chosen, gap 10, then the label.
function SortItem({
  role,
  checked,
  onClick,
  children,
}: {
  role: 'menuitemradio' | 'menuitemcheckbox'
  checked: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={checked}
      onClick={onClick}
      className="hover-fill flex h-11 shrink-0 items-center gap-[10px] text-left text-fyp-secondary text-primary outline-none focus-visible:bg-selected lg:h-[32px]"
    >
      <span className="flex size-[20px] shrink-0 items-center justify-center">{checked && <Icon name="check" />}</span>
      {children}
    </button>
  )
}

// Row "⋮" menu, Seann's fixed version (Main Page 275:1885, 2026-10-16): 196
// wide, padding 12 / 16, drop shadow, level with the "⋮" circle and 11.7 to
// its left. Items 32 high, padding 0 / 5, FYP/Selected on hover; Delete has a
// line on top and the red trash without the square of the older 188:12348.
// Folders get the same items (Bertrand, 2026-10-15).
const rowItem = 'h-11 px-[5px] outline-none hover:bg-selected focus-visible:bg-selected disabled:hover:bg-transparent lg:h-[32px]'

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
  onAction: (kind: RowAction) => void
}) {
  return (
    <Menu
      onClose={onClose}
      returnFocus={returnFocus}
      style={{ top }}
      className="right-11 w-[196px] px-[16px] py-[12px] shadow-menu md:right-[51.7px]"
      label={`Actions for ${entry.name}`}
    >
      {/* A folder downloads as one ZIP with everything inside. */}
      <MenuItem className={rowItem} icon={<Icon name="download" />} onClick={() => onAction('download')}>
        Download
      </MenuItem>
      {/* Opens FILES / VERSIONS. Folders have no versions. */}
      <MenuItem
        className={rowItem}
        icon={<Icon name="versions" className="h-[15px] w-[14.93px]" />}
        disabled={entry.kind === 'folder'}
        onClick={() => onAction('versions')}
      >
        View Versions
      </MenuItem>
      <MenuItem className={rowItem} icon={<Icon name="rename" />} onClick={() => onAction('rename')}>
        Rename
      </MenuItem>
      <MenuItem className={rowItem} icon={<Icon name="move" />} onClick={() => onAction('move')}>
        Move
      </MenuItem>
      <MenuItem
        className={`${rowItem} border-t border-border`}
        danger
       
        // The 11.25 × 12.5 trash without the empty space of its 15 × 15 box (275:2183).
        icon={<Icon name="trash" className="-mx-[1.875px] -my-[1.25px]" />}
        onClick={() => onAction('delete')}
      >
        Delete
      </MenuItem>
    </Menu>
  )
}

function SearchBox({ value, onChange, compact }: { value: string; onChange: (value: string) => void; compact: boolean }) {
  return (
    <label className={`flex h-11 w-full items-center gap-[15px] rounded-[2px] border border-border px-4 focus-within:outline-2 focus-within:outline-focus-ring ${compact ? 'min-[1281px]:w-[641px]' : 'lg:w-[641px]'}`}>
      <Icon name="search" className="text-primary" />
      <input
        type="search"
        aria-label="Search files"
        placeholder="Search files and folders"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-full min-w-0 flex-1 bg-transparent text-fyp-body text-primary outline-none placeholder:text-secondary"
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
      className={`hover-fill relative grid size-11 place-items-center rounded-[3px] text-nav-ink disabled:opacity-50 md:size-[24px] md:rounded-none md:border md:border-nav-line md:disabled:opacity-30 ${icon === 'refresh' ? 'max-md:border max-md:border-nav-line' : ''}`}
    >
      <Icon name={icon} className="size-[30px] md:absolute md:-inset-px md:size-6" />
    </button>
  )
}

function Dot({ className }: { className: string }) {
  return <span aria-hidden="true" className={`size-[8px] shrink-0 rounded-full ${className}`} />
}

function Legend({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className="hidden items-center gap-[10px] md:flex">
      <Dot className={className} />
      {children}
    </span>
  )
}

function DetailsPanel({ file, compact, loading, failed, onClose, onRetry }: { file: FileEntry; compact: boolean; loading: boolean; failed: boolean; onClose: () => void; onRetry: () => void }) {
  const section = 'flex flex-col gap-[5px] border-b border-border pb-[15px]'
  return (
    // Phones use a full-screen view. Tablets and desktops keep the list beside it.
    <aside
      aria-label="Details"
      className={`fixed inset-0 z-40 flex w-full flex-col gap-[10px] overflow-y-auto bg-background px-4 py-[15px] md:static md:z-auto md:w-[clamp(230px,30%,280px)] md:shrink-0 md:max-lg:border-l md:max-lg:border-border lg:w-[293px] lg:px-[23.5px] ${compact ? 'lg:max-[1281px]:w-[264px] lg:max-[1281px]:px-5' : ''}`}
    >
      <div className="flex justify-between border-b border-border pb-[15px] md:max-lg:grid md:max-lg:grid-cols-[minmax(0,1fr)_44px] md:max-lg:gap-y-1">
        <div className="flex min-w-0 flex-col gap-[5px] md:max-lg:contents">
          <span className="flex size-[32px] items-center justify-center text-symbol-1 md:max-lg:col-start-1 md:max-lg:row-start-1 md:max-lg:self-center">
            {/* Same vectors as the row icons at 1.6× (Figma 24 × 30.4). */}
            <Icon name={file.type === 'PDF' ? 'pdf' : 'file'} className="h-[30.4px] w-[24px]" />
          </span>
          <h2 className={`truncate text-fyp-file-name text-primary md:max-lg:col-span-2 md:max-lg:row-start-2 md:max-lg:whitespace-normal md:max-lg:[overflow-wrap:anywhere] ${compact ? 'lg:max-[1281px]:whitespace-normal lg:max-[1281px]:[overflow-wrap:anywhere]' : ''}`}>{file.name}</h2>
          <span className="text-fyp-secondary text-secondary md:max-lg:col-span-2 md:max-lg:row-start-3">{file.type} File</span>
        </div>
        <button type="button" aria-label="Close details" onClick={onClose} className={`hover-dim self-start text-fyp-body text-primary md:max-lg:col-start-2 md:max-lg:row-start-1 md:max-lg:grid md:max-lg:size-11 md:max-lg:place-items-center md:max-lg:rounded-[3px] md:max-lg:border md:max-lg:border-nav-line ${compact ? 'lg:max-[1281px]:size-9 lg:max-[1281px]:shrink-0 lg:max-[1281px]:rounded-[3px] lg:max-[1281px]:border lg:max-[1281px]:border-nav-line' : ''}`}>
          ×
        </button>
      </div>
      {loading ? <LoadingStatus>Loading file details…</LoadingStatus> : failed ? (
        <RequestError message="Couldn’t load details for this file." onRetry={onRetry} />
      ) : <>
      <dl className={section}>
        <Field label="LOCATION">/ {file.path.join(' / ')}</Field>
        <Field label="SIZE">{file.size}</Field>
        <Field label="MODIFIED" mono>
          {file.modified}
        </Field>
        <Field label="UPLOADED BY">{file.uploadedBy}</Field>
        <Field label="VERSION" mono>
          {file.versions.length ? versionLabel(currentVersion(file).number) : '—'}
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
      </>}
    </aside>
  )
}

function Field({ label, mono = false, children }: { label: string; mono?: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-[5px]">
      <dt className="text-fyp-secondary text-secondary">{label}</dt>
      <dd className={`whitespace-pre text-primary md:max-[1281px]:whitespace-pre-wrap md:max-[1281px]:[overflow-wrap:anywhere] ${mono ? 'text-fyp-metadata' : 'text-fyp-secondary'}`}>{children}</dd>
    </div>
  )
}

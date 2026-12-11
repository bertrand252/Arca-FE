import { useEffect, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react'
import { Shell, type Screen } from '../components/Shell'
import { getDashboard, getSystem, reasonOf, USE_MOCKS, type DashboardApi, type Disk, type SystemApi, type User } from '../api'
import { LoadingStatus } from '../components/LoadingStatus'
import { RequestError } from '../components/RequestError'
import { dashboard as data } from '../mocks/dashboard'
import { formatBytes, getState, parseSize, subscribe, type Entry, type FileEntry } from '../mocks/files'

// Figma: "Bertrand - WIP" frames 99:2 (State A), 99:269 (State B), and
// 102:1502 (account menu). Spec: docs/dashboard-spec.md.

const block = 'border-b border-border py-[15px]'
// Below 768 the two columns stack.
const twoColumns = 'flex flex-col gap-[20px] md:flex-row md:gap-[50px]'
const column = 'flex min-w-0 flex-1 flex-col gap-[5px]'
const label = 'text-fyp-secondary text-primary uppercase'
const link = 'hover-dim text-fyp-secondary text-primary underline'
const NONE = '—'

function formatSize(gb: number) {
  return gb < 1 ? `${Math.round(gb * 1000)} MB` : `${+gb.toFixed(1)} GB`
}

// Never round an incomplete protection up to "100%".
function formatProtection(percent: number) {
  const rounded = +percent.toFixed(2)
  return `${percent < 100 ? Math.min(rounded, 99.99) : rounded}%`
}

function greeting(hour: number) {
  if (hour >= 5 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 17) return 'Good afternoon'
  return 'Good evening'
}

// 2313 s → "38 min", 20 000 s → "5 hours", 1 100 000 s → "12 days".
function formatDuration(seconds: number) {
  if (seconds >= 86400) return `${Math.floor(seconds / 86400)} days`
  if (seconds >= 3600) return `${Math.floor(seconds / 3600)} hours`
  return `${Math.floor(seconds / 60)} min`
}

type Bar = { used: string; capacity: string; percent: number | null; full: boolean } // percent null: not available
type UnprotectedRow = { name: string; type: string; size: string; reason: string }

// Everything the page shows, as text. Built from the mocks or from the API.
type View = {
  status: string // after the greeting
  unprotectedSize: string | null // banner; null: no banner
  protection: string
  protectionSub: string
  integrity: string
  savings: string
  savingsSub: string
  primary: Bar
  backup: Bar
  compression: [original: string, physical: string, ratio: string, savings: string]
  system: [cpu: string, ram: string, uptime: string]
  unprotected: UnprotectedRow[] | null // null: not available
}

// Mocks: unprotected files come from the Files mock, so the two screens agree
// (Bertrand, 2026-10-29). Pending verification counts as Unprotected.
function mockView(entries: Entry[]): View {
  const files = entries
    .filter((e): e is FileEntry => e.kind === 'file' && e.protection !== 'protected')
    .map((f) => ({ name: f.name, type: f.type, sizeGb: parseSize(f.size) / 1e9, reason: f.reason }))
  // Protection counts original bytes with a verified backup copy, never compressed size.
  const unprotectedGb = files.reduce((sum, f) => sum + f.sizeGb, 0)
  const protectedGb = data.totalOriginalGb - unprotectedGb
  const protection = data.totalOriginalGb ? (protectedGb / data.totalOriginalGb) * 100 : 100
  const savings = formatSize(protectedGb - data.physicalBackupGb)
  const ratio = data.physicalBackupGb ? `${(protectedGb / data.physicalBackupGb).toFixed(2)}×` : NONE
  const bar = (usedGb: number, capacityGb: number): Bar => ({
    used: formatSize(usedGb),
    capacity: formatSize(capacityGb),
    percent: Math.min(100, (usedGb / capacityGb) * 100),
    full: usedGb >= capacityGb,
  })
  return {
    status: files.length ? `${formatSize(unprotectedGb)} needs attention.` : 'All files are protected.',
    unprotectedSize: files.length ? formatSize(unprotectedGb) : null,
    protection: formatProtection(protection),
    protectionSub: `${formatSize(protectedGb)} / ${formatSize(data.totalOriginalGb)} Protected`,
    integrity: `Last integrity check: ${data.lastIntegrityCheck} · ${data.integrityErrors} errors`,
    savings,
    savingsSub: `Compression ratio ${ratio}`,
    primary: bar(data.totalOriginalGb, data.primaryCapacityGb),
    backup: bar(data.physicalBackupGb, data.backupCapacityGb),
    compression: [formatSize(protectedGb), formatSize(data.physicalBackupGb), ratio, savings],
    system: [data.system.cpu, data.system.ram, data.system.uptime],
    // The Dashboard previews only the largest unprotected files; the full list is in Files.
    unprotected: [...files]
      .sort((a, b) => b.sizeGb - a.sizeGb)
      .slice(0, 3)
      .map((f) => ({ ...f, size: formatSize(f.sizeGb) })),
  }
}

// API: GET /api/dashboard/ and /api/dashboard/system/. A block whose status is
// not "ok" (unavailable, not_measured) or a null value reads "not available";
// mock numbers are never shown as real data. Before the answers arrive every
// value is "—". Sizes use formatBytes: real totals can be a few KB.
function apiView(d: DashboardApi | null, s: SystemApi | null): View {
  const p = d?.protection.status === 'ok' ? d.protection : null
  const c = d?.compression.status === 'ok' ? d.compression : null
  const size = (n: number | null | undefined) => (n != null ? formatBytes(n) : NONE)
  const disk = (disk: Disk | undefined): Bar =>
    disk?.configured && disk.available && disk.total_bytes && disk.used_bytes !== null
      ? {
          used: formatBytes(disk.used_bytes),
          capacity: formatBytes(disk.total_bytes),
          percent: Math.min(100, (disk.used_bytes / disk.total_bytes) * 100),
          full: disk.used_bytes >= disk.total_bytes,
        }
      : { used: d ? 'Not available' : NONE, capacity: '', percent: null, full: false }
  // Zero-byte files can be unprotected too; then the count says it.
  const files = p?.unprotected_file_count ?? 0
  const attention = p?.unprotected_bytes ? formatBytes(p.unprotected_bytes) : `${files} ${files === 1 ? 'file' : 'files'}`
  const state = p ? d!.state : null
  const ratio = c?.ratio != null ? `${c.ratio.toFixed(2)}×` : NONE
  return {
    status:
      state === 'needs_attention'
        ? `${attention} ${files === 1 || p?.unprotected_bytes ? 'needs' : 'need'} attention.`
        : state === 'all_protected'
          ? 'All files are protected.'
          : 'Protection status is not available yet.',
    unprotectedSize: state === 'needs_attention' ? attention : null,
    protection: p?.percentage != null ? formatProtection(p.percentage) : NONE,
    protectionSub:
      p?.protected_bytes != null && p.total_bytes != null ? `${size(p.protected_bytes)} / ${size(p.total_bytes)} Protected` : 'Not available yet',
    integrity: 'Last integrity check: not available yet', // integrity.status is "not_measured"
    savings: size(c?.space_saved_bytes),
    savingsSub: c?.ratio != null ? `Compression ratio ${ratio}` : 'Compression ratio not available yet',
    primary: disk(d?.storage.primary),
    backup: disk(d?.storage.redundancy),
    compression: [size(c?.original_bytes), size(c?.redundancy_bytes), ratio, size(c?.space_saved_bytes)],
    system: s
      ? [`${Math.round(s.cpu_percent)}%`, `${(s.ram_used_bytes / 1e9).toFixed(1)} / ${(s.ram_total_bytes / 1e9).toFixed(1)} GB`, formatDuration(s.uptime_seconds)]
      : [NONE, NONE, NONE],
    // The signed-in user's three largest unprotected files; REASON as in Files.
    unprotected:
      state && d?.unprotected
        ? d.unprotected.preview.map((f) => ({
            name: f.name,
            type: f.extension ? f.extension.toUpperCase() : 'File',
            size: formatBytes(f.size_bytes),
            reason: reasonOf(f.verification_status),
          }))
        : null,
  }
}

type DashboardProps = {
  user: User
  onLogout: () => Promise<void>
  onNavigate: (screen: Screen) => void
  onOpenUnprotected: () => void // Files filtered to Unprotected
  onUpload: () => void // top-bar upload icon: Files with the Upload dialog open
}

export function Dashboard({ user, onLogout, onNavigate, onOpenUnprotected, onUpload }: DashboardProps) {
  const [hour] = useState(() => new Date().getHours())
  const { entries } = useSyncExternalStore(subscribe, getState)
  const [dashboardApi, setDashboardApi] = useState<DashboardApi | null>(null)
  const [systemApi, setSystemApi] = useState<SystemApi | null>(null)
  const [dashboardSettled, setDashboardSettled] = useState(false)
  const [systemSettled, setSystemSettled] = useState(false)
  const [dashboardAttempt, setDashboardAttempt] = useState(0)
  const [systemAttempt, setSystemAttempt] = useState(0)
  useEffect(() => {
    if (USE_MOCKS) return
    let active = true
    getDashboard().then(
      (data) => { if (active) { setDashboardApi(data); setDashboardSettled(true) } },
      () => { if (active) setDashboardSettled(true) },
    )
    return () => { active = false }
  }, [dashboardAttempt])
  useEffect(() => {
    if (USE_MOCKS) return
    let active = true
    getSystem().then(
      (data) => { if (active) { setSystemApi(data); setSystemSettled(true) } },
      () => { if (active) setSystemSettled(true) },
    )
    return () => { active = false }
  }, [systemAttempt])
  const dashboardLoading = !USE_MOCKS && !dashboardSettled
  const dashboardFailed = !USE_MOCKS && dashboardSettled && !dashboardApi
  const systemLoading = !USE_MOCKS && !systemSettled
  const view = USE_MOCKS ? mockView(entries) : apiView(dashboardApi, systemApi)

  function openUnprotected(e: MouseEvent) {
    e.preventDefault()
    onOpenUnprotected()
  }

  return (
    <Shell active="home" user={user} uptime={data.statusUptime} onLogout={onLogout} onNavigate={onNavigate} onUpload={onUpload} fit>
      <section className="flex flex-col border-b border-border pb-[15px]">
        <span className="text-fyp-body text-primary">01</span>
        <h1 className="text-fyp-title text-primary">Dashboard</h1>
        <p className="text-fyp-secondary text-secondary">
          {greeting(hour)}, {user.username}. {!dashboardLoading && !dashboardFailed && view.status}
        </p>
      </section>

      {dashboardFailed && (
        <section className={block}>
          <RequestError message="Couldn’t load storage and protection data." onRetry={() => {
            setDashboardSettled(false)
            setDashboardAttempt((attempt) => attempt + 1)
          }} />
        </section>
      )}

      {view.unprotectedSize && (
        <section className={block}>
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-[10px] border-l-[6px] border-symbol-1 bg-selected py-[8px] pr-[10px] pl-[16px]"
          >
            <span className="text-fyp-body text-primary">{view.unprotectedSize} Unprotected — no verified backup copy</span>
            <a href="#" className={link} onClick={openUnprotected}>
              View unprotected data →
            </a>
          </div>
        </section>
      )}

      <section className={`${block} ${twoColumns}`}>
        <div className={column}>
          <h2 className={label}>Protection</h2>
          {dashboardLoading ? <LoadingStatus>Loading protection…</LoadingStatus> : <>
            <p className="text-fyp-title text-primary">{view.protection}</p>
            <p className="text-fyp-secondary text-secondary">{view.protectionSub}</p>
            <p className="text-fyp-secondary text-secondary">{view.integrity}</p>
          </>}
        </div>
        <div className={column}>
          <h2 className={label}>Storage savings</h2>
          {dashboardLoading ? <LoadingStatus>Loading storage savings…</LoadingStatus> : <>
            <p className="text-fyp-title text-primary">{view.savings}</p>
            <p className="text-fyp-secondary text-secondary">{view.savingsSub}</p>
          </>}
        </div>
      </section>

      <section className={`${block} ${twoColumns}`}>
        <CapacityBar title="Primary storage" bar={view.primary} loading={dashboardLoading} />
        <CapacityBar title="Backup storage" bar={view.backup} loading={dashboardLoading} />
      </section>

      <section className={`${block} ${twoColumns}`}>
        <div className={column}>
          <h2 className={label}>Compression</h2>
          {dashboardLoading ? <LoadingStatus>Loading compression…</LoadingStatus> : <>
            <DetailRow name="Original protected">{view.compression[0]}</DetailRow>
            <DetailRow name="Physical backup">{view.compression[1]}</DetailRow>
            <DetailRow name="Compression ratio">{view.compression[2]}</DetailRow>
            <DetailRow name="Storage savings">{view.compression[3]}</DetailRow>
          </>}
        </div>
        <div className={column}>
          <h2 className={label}>System</h2>
          {systemLoading ? <LoadingStatus>Loading system metrics…</LoadingStatus> : !USE_MOCKS && !systemApi ? (
            <RequestError message="Couldn’t load CPU, RAM, or uptime." onRetry={() => {
              setSystemSettled(false)
              setSystemAttempt((attempt) => attempt + 1)
            }} />
          ) : <>
            <DetailRow name="CPU">{view.system[0]}</DetailRow>
            <DetailRow name="RAM">{view.system[1]}</DetailRow>
            <DetailRow name="Uptime">{view.system[2]}</DetailRow>
          </>}
        </div>
      </section>

      <section className="flex flex-col gap-[5px] py-[15px]">
        <div className="flex items-center justify-between gap-[10px]">
          <h2 className={label}>Unprotected files</h2>
          {/* Hidden only when the list is known to be empty. */}
          {(view.unprotected === null || view.unprotected.length > 0) && (
            <a href="#" className={link} onClick={openUnprotected}>
              View all in Files →
            </a>
          )}
        </div>
        {dashboardLoading ? (
          <LoadingStatus>Loading unprotected files…</LoadingStatus>
        ) : view.unprotected === null ? (
          <p className="text-fyp-secondary text-secondary">The list of unprotected files is not available yet.</p>
        ) : view.unprotected.length === 0 ? (
          <p className="text-fyp-secondary text-secondary">All files are protected. Nothing to fix.</p>
        ) : (
          <div role="table" aria-label="Unprotected files">
            <TableRow header cells={['Name', 'Type', 'Size', 'Reason']} />
            {view.unprotected.map((file) => (
              <TableRow key={file.name} cells={[file.name, file.type, file.size, file.reason]} />
            ))}
          </div>
        )}
      </section>
    </Shell>
  )
}

function CapacityBar({ title, bar, loading }: { title: string; bar: Bar; loading: boolean }) {
  return (
    <div className={column}>
      <h2 className={label}>{title}</h2>
      {loading ? <LoadingStatus>Loading capacity…</LoadingStatus> : <>
      <div className="flex justify-between gap-[10px] text-fyp-secondary text-primary">
        <span>{bar.capacity ? `${bar.used} / ${bar.capacity}` : bar.used}</span>
        {bar.percent !== null && (
          <span>
            {Math.round(bar.percent)}%{bar.full && ' · Full'}
          </span>
        )}
      </div>
      <div className="h-[10px] bg-secondary" aria-hidden="true">
        <div className={`h-full ${bar.full ? 'bg-symbol-1' : 'bg-primary'}`} style={{ width: `${bar.percent ?? 0}%` }} />
      </div>
      </>}
    </div>
  )
}

function DetailRow({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-[10px] text-fyp-secondary">
      <span className="text-secondary">{name}</span>
      <span className="text-primary">{children}</span>
    </div>
  )
}

// Below 768: NAME and SIZE only.
function TableRow({ cells, header = false }: { cells: string[]; header?: boolean }) {
  const [name, type, size, reason] = cells
  const role = header ? 'columnheader' : 'cell'
  return (
    <div
      role="row"
      className={`grid grid-cols-[minmax(0,1fr)_65px] items-center gap-x-[16px] border-b border-border px-4 last:border-b-0 md:grid-cols-[minmax(0,1fr)_50px_65px_250px] md:gap-x-[45px] ${
        header ? 'py-4 text-fyp-secondary text-primary uppercase' : 'py-3 text-fyp-secondary text-secondary'
      }`}
    >
      <span role={role} className={header ? undefined : 'truncate text-fyp-body text-primary'}>
        {name}
      </span>
      <span role={role} className="hidden md:block">
        {type}
      </span>
      <span role={role}>{size}</span>
      <span role={role} className="hidden md:block">
        {reason}
      </span>
    </div>
  )
}

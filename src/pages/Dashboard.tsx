import { useState, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react'
import { Shell, type Screen } from '../components/Shell'
import type { User } from '../mocks/auth'
import { dashboard as data } from '../mocks/dashboard'
import { getState, parseSize, subscribe, type FileEntry } from '../mocks/files'

// Figma: "Bertrand - WIP" frames 99:2 (State A), 99:269 (State B), and
// 102:1502 (account menu). Spec: docs/dashboard-spec.md.

const block = 'border-b border-border py-[15px]'
// Below 768 the two columns stack.
const twoColumns = 'flex flex-col gap-[20px] md:flex-row md:gap-[50px]'
const column = 'flex min-w-0 flex-1 flex-col gap-[5px]'
const label = 'text-fyp-secondary text-primary uppercase'
const link = 'hover-dim text-fyp-secondary text-primary underline'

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

type DashboardProps = {
  user: User
  onLogout: () => void
  onNavigate: (screen: Screen) => void
  onOpenUnprotected: () => void // Files filtered to Unprotected
  onUpload: () => void // top-bar upload icon: Files with the Upload dialog open
}

export function Dashboard({ user, onLogout, onNavigate, onOpenUnprotected, onUpload }: DashboardProps) {
  const [hour] = useState(() => new Date().getHours())
  // Unprotected files come from the Files mock, so the two screens agree
  // (Bertrand, 2026-10-29). Pending verification counts as Unprotected.
  const { entries } = useSyncExternalStore(subscribe, getState)
  const unprotectedFiles = entries
    .filter((e): e is FileEntry => e.kind === 'file' && e.protection !== 'protected')
    .map((f) => ({ name: f.name, type: f.type, sizeGb: parseSize(f.size) / 1e9, reason: f.reason }))
  function openUnprotected(e: MouseEvent) {
    e.preventDefault()
    onOpenUnprotected()
  }
  // Protection counts original bytes with a verified backup copy, never compressed size.
  const unprotectedGb = unprotectedFiles.reduce((sum, f) => sum + f.sizeGb, 0)
  const protectedOriginalGb = data.totalOriginalGb - unprotectedGb
  const protection = data.totalOriginalGb ? (protectedOriginalGb / data.totalOriginalGb) * 100 : 100
  const allProtected = unprotectedFiles.length === 0
  const savingsGb = protectedOriginalGb - data.physicalBackupGb
  const ratio = data.physicalBackupGb ? `${(protectedOriginalGb / data.physicalBackupGb).toFixed(2)}×` : '—'
  const backupFull = data.physicalBackupGb >= data.backupCapacityGb
  // The Dashboard previews only the largest unprotected files; the full list is in Files.
  const largestUnprotected = [...unprotectedFiles].sort((a, b) => b.sizeGb - a.sizeGb).slice(0, 3)

  return (
    <Shell active="home" user={user} uptime={data.statusUptime} onLogout={onLogout} onNavigate={onNavigate} onUpload={onUpload} fit>
      <section className="flex flex-col border-b border-border pb-[15px]">
        <span className="text-fyp-body text-primary">01</span>
        <h1 className="text-fyp-title text-primary">Dashboard</h1>
        <p className="text-fyp-secondary text-secondary">
          {greeting(hour)}, {user.username}.{' '}
          {allProtected ? 'All files are protected.' : `${formatSize(unprotectedGb)} needs attention.`}
        </p>
      </section>

      {!allProtected && (
        <section className={block}>
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-[10px] border-l-[6px] border-symbol-1 bg-selected py-[8px] pr-[10px] pl-[16px]"
          >
            <span className="text-fyp-body text-primary">
              {formatSize(unprotectedGb)} Unprotected — no verified backup copy
            </span>
            <a href="#" className={link} onClick={openUnprotected}>
              View unprotected data →
            </a>
          </div>
        </section>
      )}

      <section className={`${block} ${twoColumns}`}>
        <div className={column}>
          <h2 className={label}>Protection</h2>
          <p className="text-fyp-title text-primary">{formatProtection(protection)}</p>
          <p className="text-fyp-secondary text-secondary">
            {formatSize(protectedOriginalGb)} / {formatSize(data.totalOriginalGb)} Protected
          </p>
          <p className="text-fyp-secondary text-secondary">
            Last integrity check: {data.lastIntegrityCheck} · {data.integrityErrors} errors
          </p>
        </div>
        <div className={column}>
          <h2 className={label}>Storage savings</h2>
          <p className="text-fyp-title text-primary">{formatSize(savingsGb)}</p>
          <p className="text-fyp-secondary text-secondary">Compression ratio {ratio}</p>
        </div>
      </section>

      <section className={`${block} ${twoColumns}`}>
        <CapacityBar title="Primary storage" usedGb={data.totalOriginalGb} capacityGb={data.primaryCapacityGb} />
        <CapacityBar
          title="Backup storage"
          usedGb={data.physicalBackupGb}
          capacityGb={data.backupCapacityGb}
          full={backupFull}
        />
      </section>

      <section className={`${block} ${twoColumns}`}>
        <div className={column}>
          <h2 className={label}>Compression</h2>
          <DetailRow name="Original protected">{formatSize(protectedOriginalGb)}</DetailRow>
          <DetailRow name="Physical backup">{formatSize(data.physicalBackupGb)}</DetailRow>
          <DetailRow name="Compression ratio">{ratio}</DetailRow>
          <DetailRow name="Storage savings">{formatSize(savingsGb)}</DetailRow>
        </div>
        <div className={column}>
          <h2 className={label}>System</h2>
          <DetailRow name="CPU">{data.system.cpu}</DetailRow>
          <DetailRow name="RAM">{data.system.ram}</DetailRow>
          <DetailRow name="Uptime">{data.system.uptime}</DetailRow>
        </div>
      </section>

      <section className={`${block} flex flex-col gap-[5px]`}>
        <div className="flex items-center justify-between gap-[10px]">
          <h2 className={label}>Unprotected files</h2>
          {unprotectedFiles.length > 0 && (
            <a href="#" className={link} onClick={openUnprotected}>
              View all in Files →
            </a>
          )}
        </div>
        {unprotectedFiles.length === 0 ? (
          <p className="text-fyp-secondary text-secondary">All files are protected. Nothing to fix.</p>
        ) : (
          <div role="table" aria-label="Unprotected files">
            <TableRow header cells={['Name', 'Type', 'Size', 'Reason']} />
            {largestUnprotected.map((file) => (
              <TableRow key={file.name} cells={[file.name, file.type, formatSize(file.sizeGb), file.reason]} />
            ))}
          </div>
        )}
      </section>
    </Shell>
  )
}

function CapacityBar({
  title,
  usedGb,
  capacityGb,
  full = false,
}: {
  title: string
  usedGb: number
  capacityGb: number
  full?: boolean
}) {
  const percent = Math.min(100, (usedGb / capacityGb) * 100)
  return (
    <div className={column}>
      <h2 className={label}>{title}</h2>
      <div className="flex justify-between gap-[10px] text-fyp-secondary text-primary">
        <span>
          {formatSize(usedGb)} / {formatSize(capacityGb)}
        </span>
        <span>
          {Math.round(percent)}%{full && ' · Full'}
        </span>
      </div>
      <div className="h-[10px] bg-secondary" aria-hidden="true">
        <div className={`h-full ${full ? 'bg-symbol-1' : 'bg-primary'}`} style={{ width: `${percent}%` }} />
      </div>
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
      className={`grid grid-cols-[minmax(0,1fr)_65px] items-center gap-x-[16px] border-b border-border px-[11.5px] last:border-b-0 md:grid-cols-[1fr_50px_65px_250px] md:gap-x-[45px] ${
        header ? 'py-[15px] text-fyp-secondary text-primary uppercase' : 'py-[8px] text-fyp-secondary text-secondary'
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

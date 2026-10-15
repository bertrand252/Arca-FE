import { useState, type MouseEvent, type ReactNode } from 'react'
import { Shell, type Screen } from '../components/Shell'
import type { User } from '../mocks/auth'
import { dashboard as data } from '../mocks/dashboard'

// Figma: "Bertrand - WIP" frames 99:2 (State A), 99:269 (State B), and
// 102:1502 (account menu). Spec: docs/dashboard-spec.md.

const block = 'border-b border-border py-[15px]'
const twoColumns = 'flex gap-[50px]'
const column = 'flex min-w-0 flex-1 flex-col gap-[5px]'
const label = 'text-fyp-secondary text-primary uppercase'
const link = 'text-fyp-secondary text-primary underline'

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
}

export function Dashboard({ user, onLogout, onNavigate, onOpenUnprotected }: DashboardProps) {
  const [hour] = useState(() => new Date().getHours())
  function openUnprotected(e: MouseEvent) {
    e.preventDefault()
    onOpenUnprotected()
  }
  // Protection counts original bytes with a verified backup copy, never compressed size.
  const protection = data.totalOriginalGb
    ? (data.protectedOriginalGb / data.totalOriginalGb) * 100
    : 100
  const unprotectedGb = data.totalOriginalGb - data.protectedOriginalGb
  const allProtected = protection >= 100
  const savingsGb = data.protectedOriginalGb - data.physicalBackupGb
  const ratio = data.physicalBackupGb
    ? `${(data.protectedOriginalGb / data.physicalBackupGb).toFixed(2)}×`
    : '—'
  const backupFull = data.physicalBackupGb >= data.backupCapacityGb
  // The Dashboard previews only the largest unprotected files; the full list is in Files.
  const largestUnprotected = [...data.unprotectedFiles].sort((a, b) => b.sizeGb - a.sizeGb).slice(0, 3)

  return (
    <Shell active="home" user={user} uptime={data.statusUptime} onLogout={onLogout} onNavigate={onNavigate} fit>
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
            className="flex items-center justify-between gap-[10px] border-l-[6px] border-symbol-1 bg-selected py-[8px] pr-[10px] pl-[16px]"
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
            {data.protectedOriginalGb} / {data.totalOriginalGb} GB Protected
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
          <DetailRow name="Original protected">{formatSize(data.protectedOriginalGb)}</DetailRow>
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
          {data.unprotectedFiles.length > 0 && (
            <a href="#" className={link} onClick={openUnprotected}>
              View all in Files →
            </a>
          )}
        </div>
        {data.unprotectedFiles.length === 0 ? (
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

function TableRow({ cells, header = false }: { cells: string[]; header?: boolean }) {
  const [name, ...rest] = cells
  return (
    <div
      role="row"
      className={`grid grid-cols-[1fr_50px_65px_250px] items-center gap-x-[45px] border-b border-border px-[11.5px] last:border-b-0 ${
        header ? 'py-[15px] text-fyp-secondary text-primary uppercase' : 'py-[8px] text-fyp-secondary text-secondary'
      }`}
    >
      <span role={header ? 'columnheader' : 'cell'} className={header ? undefined : 'text-fyp-body text-primary'}>
        {name}
      </span>
      {rest.map((cell, i) => (
        <span key={i} role={header ? 'columnheader' : 'cell'}>
          {cell}
        </span>
      ))}
    </div>
  )
}

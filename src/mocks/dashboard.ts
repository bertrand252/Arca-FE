// Mock dashboard data until the Django API contract exists (see docs/api.md once
// added). Both states come from docs/dashboard-spec.md. Sizes are in GB of
// original (uncompressed) data unless the name says "physical".
// The unprotected files and protected bytes are not here: the Dashboard
// counts them from the Files mock, so both screens agree (Bertrand, 2026-10-29).

export type DashboardData = {
  totalOriginalGb: number // all original bytes on primary storage
  physicalBackupGb: number // bytes the backup copies use on backup storage
  primaryCapacityGb: number
  backupCapacityGb: number
  lastIntegrityCheck: string
  integrityErrors: number
  system: { cpu: string; ram: string; uptime: string }
  statusUptime: string // footer status; differs from system.uptime in Figma; open item in the spec
}

const shared = {
  primaryCapacityGb: 1000,
  backupCapacityGb: 500,
  lastIntegrityCheck: '2 hours ago',
  integrityErrors: 0,
  system: { cpu: '14%', ram: '3.8 / 32 GB', uptime: '12 days' },
  statusUptime: '67D 06H 07M',
}

// State A: everything protected (the Files mock marks every file verified).
const stateA: DashboardData = { ...shared, totalOriginalGb: 612, physicalBackupGb: 291 }

// State B: backup storage full; the Files mock has 2 files with no backup
// copy and 1 pending verification (about 86 GB unprotected).
const stateB: DashboardData = { ...shared, totalOriginalGb: 820, physicalBackupGb: 500 }

// Open the app with ?state=a to see State A; State B is the default.
// ponytail: synchronous mock; becomes an async fetch with a loading state once the API exists.
export const allProtected = new URLSearchParams(location.search).get('state') === 'a'
export const dashboard: DashboardData = allProtected ? stateA : stateB

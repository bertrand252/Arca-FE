// Mock dashboard data until the Django API contract exists (see docs/api.md once
// added). Both states come from docs/dashboard-spec.md. Sizes are in GB of
// original (uncompressed) data unless the name says "physical".

export type UnprotectedFile = {
  name: string
  type: string
  sizeGb: number
  reason: 'Backup storage full' | 'Verification pending'
}

export type DashboardData = {
  totalOriginalGb: number // all original bytes on primary storage
  protectedOriginalGb: number // original bytes with a verified backup copy
  physicalBackupGb: number // bytes the backup copies use on backup storage
  primaryCapacityGb: number
  backupCapacityGb: number
  lastIntegrityCheck: string
  integrityErrors: number
  system: { cpu: string; ram: string; uptime: string }
  statusUptime: string // sidebar status; differs from system.uptime in Figma; open item in the spec
  unprotectedFiles: UnprotectedFile[]
}

const shared = {
  primaryCapacityGb: 1000,
  backupCapacityGb: 500,
  lastIntegrityCheck: '2 hours ago',
  integrityErrors: 0,
  system: { cpu: '14%', ram: '3.8 / 32 GB', uptime: '12 days' },
  statusUptime: '67D 06H 07M',
}

// State A: everything protected.
export const stateA: DashboardData = {
  ...shared,
  totalOriginalGb: 612,
  protectedOriginalGb: 612,
  physicalBackupGb: 291,
  unprotectedFiles: [],
}

// State B: backup storage full, 170 GB unprotected.
export const stateB: DashboardData = {
  ...shared,
  totalOriginalGb: 820,
  protectedOriginalGb: 650,
  physicalBackupGb: 500,
  unprotectedFiles: [
    { name: 'dataset_2026.csv', type: 'CSV', sizeGb: 48.2, reason: 'Backup storage full' },
    { name: 'raw_photos.zip', type: 'ZIP', sizeGb: 37.5, reason: 'Backup storage full' },
    { name: 'server_logs.txt', type: 'TXT', sizeGb: 26.1, reason: 'Backup storage full' },
    { name: 'drone_scan.png', type: 'PNG', sizeGb: 1.8, reason: 'Backup storage full' },
    { name: 'thesis_draft.pdf', type: 'PDF', sizeGb: 0.12, reason: 'Verification pending' },
  ],
}

// Open the app with ?state=a to see State A; State B is the default.
// ponytail: synchronous mock; becomes an async fetch with a loading state once the API exists.
export const dashboard: DashboardData =
  new URLSearchParams(location.search).get('state') === 'a' ? stateA : stateB

export type RecordOrigin = 'cscp_import' | 'company_entered'

export type EntityKey = 'products' | 'chemicals' | 'companies' | 'reports' | 'activity'

export type CellValue = string | number | null

export type ManagedRecord = {
  id: string
  origin: RecordOrigin
  source: string
  sourceRecordedAt: string | null
  updatedAt: string | null
  [field: string]: CellValue
}

export type ActivityLogEntry = ManagedRecord & {
  occurredAt: string
  action: 'create' | 'update' | 'delete'
  entity: Exclude<EntityKey, 'activity'>
  recordId: string
  actor: string
}

export type DatabaseStatus = {
  connected: boolean
  message: string
}

export type ManagementData = {
  database: DatabaseStatus
  snapshot: { file: string; retrievedOn: string; sampleNote: string }
  totals: { products: number; chemicals: number; companies: number; reports: number }
  products: ManagedRecord[]
  chemicals: ManagedRecord[]
  companies: ManagedRecord[]
  reports: ManagedRecord[]
  activity: ActivityLogEntry[]
}

export type MutationResult = { ok: true } | { ok: false; error: string }

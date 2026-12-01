import { cscpSummary } from './cscp-summary'
import sample from './cscp-sample.json'
import { getDatabaseStatus } from './db'
import type { ManagedRecord, ManagementData } from './management-types'

const SNAPSHOT_FILE = 'cscpopendata.csv'
const SOURCE = 'CSCP open data (CDPH)'

function imported<T extends Record<string, unknown>>(
  row: T,
  sourceRecordedAt: string | null,
  updatedAt: string | null,
): ManagedRecord {
  return {
    ...(row as Record<string, ManagedRecord[string]>),
    id: String(row.id),
    origin: 'cscp_import',
    source: SOURCE,
    sourceRecordedAt,
    updatedAt,
  }
}

/**
 * Data-access seam for the Data Management portal. When MySQL is connected,
 * replace the snapshot reads with parameterized SELECTs that return the same
 * ManagementData shape (imported + company-entered rows, plus activity_log).
 */
export async function getManagementData(): Promise<ManagementData> {
  return {
    database: getDatabaseStatus(),
    snapshot: {
      file: SNAPSHOT_FILE,
      retrievedOn: '2026-11-30',
      sampleNote:
        'Products and chemical reports show a fixed sample of 60 real products (and all of their reports) from the CSCP file. Chemicals and companies list every entry in the file.',
    },
    totals: {
      products: cscpSummary.totals.products,
      chemicals: cscpSummary.totals.chemicals,
      companies: cscpSummary.totals.companies,
      reports: cscpSummary.totals.records,
    },
    products: sample.products.map((p) => imported(p, p.initialReported, p.mostRecentReported)),
    chemicals: sample.chemicals.map((c) => imported(c, null, null)),
    companies: sample.companies.map((c) => imported(c, null, null)),
    reports: sample.reports.map((r) => imported(r, r.createdAt, r.updatedAt)),
    activity: [],
  }
}

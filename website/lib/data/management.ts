
import { getDb } from './db'
import type { RowDataPacket } from 'mysql2'
import type {
  ManagedRecord,
  ManagementData,
} from './management-types'

const SOURCE = 'CSCP open data (CDPH)'

type CountRow = RowDataPacket & { total: number }

type Origin = 'CSCP_IMPORT' | 'COMPANY_ENTERED'

type ProductRow = RowDataPacket & {
  product_id: number
  product_name: string
  brand_name: string | null
  company_name: string
  primary_category: string
  subcategory: string | null
  chemical_count: number
  initial_reported: Date | string | null
  record_origin: Origin
  updated_at: Date | string | null
}

type ChemicalRow = RowDataPacket & {
  chemical_id: number
  chemical_name: string
  cas_number: string | null
  product_count: number
  record_origin: Origin
}

type CompanyRow = RowDataPacket & {
  company_id: number
  company_name: string
  brand_count: number
  product_count: number
  record_origin: Origin
}

type ReportRow = RowDataPacket & {
  source_record_id: number
  product_name: string
  chemical_name: string | null
  cas_number: string | null
  initial_date_reported: Date | string | null
  discontinued_date: Date | string | null
  record_origin: Origin
  updated_at: Date | string | null
}

type ActivityRow = RowDataPacket & {
  audit_id: number
  user_id: number | null
  action_type: 'CREATE' | 'UPDATE' | 'DELETE'
  table_name: string
  record_key: string | null
  action_timestamp: Date | string
}

function dateValue(value: Date | string | null): string | null {
  if (!value) return null

  if (value instanceof Date) {
    return value.toISOString().slice(0, 10)
  }

  return String(value).slice(0, 10)
}

function originValue(value: Origin) {
  return value === 'CSCP_IMPORT'
    ? 'cscp_import'
    : 'company_entered'
}

function managed(
  row: Record<string, unknown>,
  id: string,
  origin: Origin,
  sourceRecordedAt: string | null = null,
  updatedAt: string | null = null,
): ManagedRecord {
  return {
    ...row,
    id,
    origin: originValue(origin),
    source: origin === 'CSCP_IMPORT' ? SOURCE : 'Company-entered',
    sourceRecordedAt,
    updatedAt,
  } as ManagedRecord
}

export async function getManagementData(): Promise<ManagementData> {
  const db = getDb()

  const [
    [productRows],
    [chemicalRows],
    [companyRows],
    [reportRows],
    [productCount],
    [chemicalCount],
    [companyCount],
    [reportCount],
    [activityRows],
  ] = await Promise.all([
    db.query<ProductRow[]>(`
      SELECT
        p.product_id,
        p.product_name,
        COALESCE(b.brand_name, p.brand_name_source) AS brand_name,
        c.company_name,
        pc.primary_category,
        s.subcategory,
        COUNT(DISTINCT r.chemical_id) AS chemical_count,
        MIN(r.initial_date_reported) AS initial_reported,
        p.record_origin,
        p.updated_at
      FROM products p
      LEFT JOIN brands b
        ON p.brand_id = b.brand_id
      LEFT JOIN companies c
        ON p.company_id = c.company_id
      LEFT JOIN primary_categories pc
        ON p.primary_category_id = pc.primary_category_id
      LEFT JOIN subcategories s
        ON p.subcategory_id = s.subcategory_id
      LEFT JOIN chemical_reports r
        ON p.product_id = r.product_id
      GROUP BY
        p.product_id,
        p.product_name,
        b.brand_name,
        p.brand_name_source,
        c.company_name,
        pc.primary_category,
        s.subcategory,
        p.record_origin,
        p.updated_at
      ORDER BY p.product_id
      LIMIT 500
    `),

    db.query<ChemicalRow[]>(`
      SELECT
        ch.chemical_id,
        ch.chemical_name,
        MIN(r.cas_number_source) AS cas_number,
        COUNT(DISTINCT r.product_id) AS product_count,
        ch.record_origin
      FROM chemicals ch
      LEFT JOIN chemical_reports r
        ON ch.chemical_id = r.chemical_id
      GROUP BY
        ch.chemical_id,
        ch.chemical_name,
        ch.record_origin
      ORDER BY ch.chemical_name
      LIMIT 500
    `),

    db.query<CompanyRow[]>(`
      SELECT
        c.company_id,
        c.company_name,
        COUNT(DISTINCT b.brand_id) AS brand_count,
        COUNT(DISTINCT p.product_id) AS product_count,
        c.record_origin
      FROM companies c
      LEFT JOIN brands b
        ON c.company_id = b.company_id
      LEFT JOIN products p
        ON c.company_id = p.company_id
      GROUP BY
        c.company_id,
        c.company_name,
        c.record_origin
      ORDER BY c.company_name
      LIMIT 500
    `),

    db.query<ReportRow[]>(`
      SELECT
        r.source_record_id,
        p.product_name,
        r.chemical_name_source AS chemical_name,
        r.cas_number_source AS cas_number,
        r.initial_date_reported,
        r.discontinued_date,
        r.record_origin,
        r.updated_at
      FROM chemical_reports r
      LEFT JOIN products p
        ON r.product_id = p.product_id
      ORDER BY r.source_record_id
      LIMIT 500
    `),

    db.query<CountRow[]>(`
      SELECT COUNT(*) AS total FROM products
    `),

    db.query<CountRow[]>(`
      SELECT COUNT(*) AS total FROM chemicals
    `),

    db.query<CountRow[]>(`
      SELECT COUNT(*) AS total FROM companies
    `),

    db.query<CountRow[]>(`
      SELECT COUNT(*) AS total FROM chemical_reports
    `),

    db.query<ActivityRow[]>(`
      SELECT
        audit_id,
        user_id,
        action_type,
        table_name,
        record_key,
        action_timestamp
      FROM audit_logs
      WHERE action_type IN ('CREATE', 'UPDATE', 'DELETE')
      ORDER BY action_timestamp DESC
      LIMIT 50
    `),
  ])

  return {
    database: {
      connected: true,
      message: 'Connected to the Beyond the Vanity MySQL database.',
    },

    snapshot: {
      file: 'MySQL database',
      retrievedOn: new Date().toISOString().slice(0, 10),
      sampleNote:
        'Showing up to 500 records per section. Totals reflect the complete database.',
    },

    totals: {
      products: productCount[0].total,
      chemicals: chemicalCount[0].total,
      companies: companyCount[0].total,
      reports: reportCount[0].total,
    },

    products: productRows.map((r) =>
      managed(
        {
          name: r.product_name,
          brand: r.brand_name,
          company: r.company_name,
          primaryCategory: r.primary_category,
          subCategory: r.subcategory,
          chemicalCount: Number(r.chemical_count),
          initialReported: dateValue(r.initial_reported),
        },
        String(r.product_id),
        r.record_origin,
        dateValue(r.initial_reported),
        dateValue(r.updated_at),
      ),
    ),

    chemicals: chemicalRows.map((r) =>
      managed(
        {
          name: r.chemical_name,
          casNumber: r.cas_number,
          productCount: Number(r.product_count),
        },
        String(r.chemical_id),
        r.record_origin,
      ),
    ),

    companies: companyRows.map((r) =>
      managed(
        {
          name: r.company_name,
          companyId: r.company_id,
          brandCount: Number(r.brand_count),
          productCount: Number(r.product_count),
        },
        String(r.company_id),
        r.record_origin,
      ),
    ),

    reports: reportRows.map((r) =>
      managed(
        {
          productName: r.product_name,
          chemicalName: r.chemical_name,
          casNumber: r.cas_number,
          createdAt: dateValue(r.initial_date_reported),
          removedAt: dateValue(r.discontinued_date),
        },
        String(r.source_record_id),
        r.record_origin,
        dateValue(r.initial_date_reported),
        dateValue(r.updated_at),
      ),
    ),

    activity: activityRows.map((r) => ({
      id: String(r.audit_id),
      origin: 'company_entered',
      source: 'Audit log',
      sourceRecordedAt: dateValue(r.action_timestamp),
      updatedAt: null,
      occurredAt: dateValue(r.action_timestamp) ?? '',
      action: r.action_type.toLowerCase() as
        | 'create'
        | 'update'
        | 'delete',
      entity: (
        r.table_name === 'chemical_reports'
          ? 'reports'
          : r.table_name
      ) as 'products' | 'chemicals' | 'companies' | 'reports',
      recordId: String(r.record_key ?? ''),
      actor: String(r.user_id ?? 'System'),
    })),
  }
}

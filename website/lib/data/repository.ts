
import { getDb } from './db'
import type { RowDataPacket } from 'mysql2'
import type { DashboardSummary } from './cscp-summary'

export type DashboardFilters = {
  year?: string
  category?: number
  brand?: number
  company?: number
}

export type FilterOption = {
  id: number
  name: string
}

export type DashboardFilterOptions = {
  years: string[]
  categories: FilterOption[]
  brands: FilterOption[]
  companies: FilterOption[]
}

type ValueRow = RowDataPacket & {
  name: string
  count: number
}

type YearRow = RowDataPacket & {
  year: number | string
  count: number
}

type DateRow = RowDataPacket & {
  start: string | null
  end: string | null
}

type OptionRow = RowDataPacket & {
  id: number
  name: string
}

function buildFilters(filters: DashboardFilters) {
  const conditions: string[] = []
  const values: (string | number)[] = []

  if (filters.category) {
    conditions.push('p.primary_category_id = ?')
    values.push(filters.category)
  }

  if (filters.brand) {
    conditions.push('p.brand_id = ?')
    values.push(filters.brand)
  }

  if (filters.company) {
    conditions.push('p.company_id = ?')
    values.push(filters.company)
  }

  if (filters.year && /^\d{4}$/.test(filters.year)) {
    conditions.push(`
      EXISTS (
        SELECT 1
        FROM chemical_reports yr
        WHERE yr.product_id = p.product_id
          AND YEAR(yr.initial_date_reported) = ?
      )
    `)
    values.push(Number(filters.year))
  }

  return {
    productWhere: conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : '',
    productValues: values,
    reportWhere:
      filters.year && /^\d{4}$/.test(filters.year)
        ? 'AND YEAR(r.initial_date_reported) = ?'
        : '',
    reportValues:
      filters.year && /^\d{4}$/.test(filters.year)
        ? [Number(filters.year)]
        : [],
  }
}

export async function getDashboardFilterOptions(): Promise<DashboardFilterOptions> {
  const db = getDb()

  const [[years], [categories], [brands], [companies]] = await Promise.all([
    db.query<YearRow[]>(`
      SELECT DISTINCT YEAR(initial_date_reported) AS year
      FROM chemical_reports
      WHERE initial_date_reported IS NOT NULL
      ORDER BY year
    `),

    db.query<OptionRow[]>(`
      SELECT primary_category_id AS id,
             primary_category AS name
      FROM primary_categories
      ORDER BY name
    `),

    db.query<OptionRow[]>(`
      SELECT brand_id AS id,
             brand_name AS name
      FROM brands
      ORDER BY name
    `),

    db.query<OptionRow[]>(`
      SELECT company_id AS id,
             company_name AS name
      FROM companies
      ORDER BY name
    `),
  ])

  return {
    years: years.map((r) => String(r.year)),
    categories: categories.map((r) => ({
      id: Number(r.id),
      name: r.name,
    })),
    brands: brands.map((r) => ({
      id: Number(r.id),
      name: r.name,
    })),
    companies: companies.map((r) => ({
      id: Number(r.id),
      name: r.name,
    })),
  }
}

export async function getDashboardSummary(
  filters: DashboardFilters = {},
): Promise<DashboardSummary> {
  const db = getDb()
  const { productWhere, productValues, reportWhere, reportValues } =
    buildFilters(filters)

  const [
    [totals],
    [dates],
    [topChemicals],
    [categories],
    [topCompanies],
    [yearly],
    [chemicalDistribution],
  ] = await Promise.all([
    db.query<RowDataPacket[]>(
      `
      SELECT
        COUNT(DISTINCT p.product_id) AS products,
        COUNT(DISTINCT p.company_id) AS companies,
        COUNT(DISTINCT p.brand_id) AS brands,
        COUNT(DISTINCT r.source_record_id) AS records,
        COUNT(DISTINCT r.chemical_id) AS chemicals,
        COUNT(DISTINCT p.primary_category_id) AS primaryCategories,
        COUNT(DISTINCT CASE
          WHEN r.discontinued_date IS NOT NULL THEN p.product_id
        END) AS discontinuedProducts,
        SUM(CASE
          WHEN r.discontinued_date IS NOT NULL THEN 1
          ELSE 0
        END) AS chemicalRemovedRecords,
        (
          SELECT ROUND(
            COALESCE(SUM(pc_counts.chemical_count), 0) /
            NULLIF(COUNT(*), 0),
            2
          )
          FROM (
            SELECT
              p2.product_id,
              COUNT(DISTINCT pc.chemical_id) AS chemical_count
            FROM products p2
            LEFT JOIN product_chemical pc
              ON pc.product_id = p2.product_id
            ${productWhere.replaceAll('p.', 'p2.')}
            GROUP BY p2.product_id
          ) pc_counts
        ) AS avgChemicalsPerProduct
      FROM products p
      LEFT JOIN chemical_reports r
        ON r.product_id = p.product_id
        ${reportWhere}
      ${productWhere}
      `,
      [...reportValues, ...productValues, ...productValues],
    ),

    db.query<DateRow[]>(
      `
      SELECT
        MIN(r.initial_date_reported) AS start,
        MAX(r.most_recent_date_reported) AS end
      FROM products p
      JOIN chemical_reports r
        ON r.product_id = p.product_id
      ${productWhere}
      ${reportWhere}
      `,
      [...productValues, ...reportValues],
    ),

    db.query<ValueRow[]>(
      `
      SELECT
        c.chemical_name AS name,
        COUNT(DISTINCT r.product_id) AS count
      FROM products p
      JOIN chemical_reports r
        ON r.product_id = p.product_id
        ${reportWhere}
      JOIN chemicals c
        ON c.chemical_id = r.chemical_id
      ${productWhere}
      GROUP BY c.chemical_id, c.chemical_name
      ORDER BY count DESC
      LIMIT 8
      `,
      [...reportValues, ...productValues],
    ),

    db.query<ValueRow[]>(
      `
      SELECT
        pc.primary_category AS name,
        COUNT(DISTINCT p.product_id) AS count
      FROM products p
      JOIN primary_categories pc
        ON pc.primary_category_id = p.primary_category_id
      ${productWhere}
      GROUP BY pc.primary_category_id, pc.primary_category
      ORDER BY count DESC
      `,
      productValues,
    ),

    db.query<ValueRow[]>(
      `
      SELECT
        c.company_name AS name,
        COUNT(DISTINCT p.product_id) AS count
      FROM products p
      JOIN companies c
        ON c.company_id = p.company_id
      ${productWhere}
      GROUP BY c.company_id, c.company_name
      ORDER BY count DESC
      LIMIT 6
      `,
      productValues,
    ),

    db.query<YearRow[]>(
      `
      SELECT
        YEAR(r.initial_date_reported) AS year,
        COUNT(DISTINCT r.product_id) AS count
      FROM products p
      JOIN chemical_reports r
        ON r.product_id = p.product_id
      ${productWhere}
      ${reportWhere}
      AND r.initial_date_reported IS NOT NULL
      GROUP BY YEAR(r.initial_date_reported)
      ORDER BY year
      `,
      [...productValues, ...reportValues],
    ),

    db.query<ValueRow[]>(
      `
      SELECT
        CAST(product_counts.chemical_count AS CHAR) AS name,
        COUNT(*) AS count
      FROM (
        SELECT
          p.product_id,
          COUNT(DISTINCT pc.chemical_id) AS chemical_count
        FROM products p
        LEFT JOIN product_chemical pc
          ON pc.product_id = p.product_id
        ${productWhere}
        GROUP BY p.product_id
      ) AS product_counts
      GROUP BY product_counts.chemical_count
      ORDER BY product_counts.chemical_count
      `,
      productValues,
    ),
  ])

  const t = totals[0]

  return {
    generatedFrom: 'Beyond the Vanity MySQL database',
    reportingWindow: {
      start: dates[0].start
        ? String(dates[0].start).slice(0, 10)
        : '',
      end: dates[0].end
        ? String(dates[0].end).slice(0, 10)
        : '',
    },
    totals: {
      records: Number(t.records ?? 0),
      products: Number(t.products ?? 0),
      companies: Number(t.companies ?? 0),
      brands: Number(t.brands ?? 0),
      chemicals: Number(t.chemicals ?? 0),
      primaryCategories: Number(t.primaryCategories ?? 0),
      discontinuedProducts: Number(t.discontinuedProducts ?? 0),
      chemicalRemovedRecords: Number(t.chemicalRemovedRecords ?? 0),
      avgChemicalsPerProduct: Number(t.avgChemicalsPerProduct ?? 0),
    },
    topChemicals: topChemicals.map((r) => ({
      name: r.name,
      count: Number(r.count),
    })),
    categories: categories.map((r) => ({
      name: r.name,
      count: Number(r.count),
    })),
    topCompanies: topCompanies.map((r) => ({
      name: r.name,
      count: Number(r.count),
    })),
    productsByInitialReportYear: yearly.map((r) => ({
      year: String(r.year),
      count: Number(r.count),
    })),
    chemicalsPerProduct: chemicalDistribution.map((r) => ({
      name: r.name,
      count: Number(r.count),
    })),
  }
}

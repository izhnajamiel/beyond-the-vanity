import type { EntityKey } from '@/lib/data/management-types'

export type ColumnDef = {
  key: string
  label: string
  format?: 'number' | 'date'
  primary?: boolean
}

export type FieldDef = {
  key: string
  label: string
  type?: 'text' | 'number' | 'date' | 'textarea'
  required?: boolean
}

export type SectionDef = {
  key: EntityKey
  label: string
  singular: string
  description: string
  columns: ColumnDef[]
  searchKeys: string[]
  filter?: { key: string; label: string; allLabel: string }
  fields: FieldDef[]
  readOnly?: boolean
  emptyMessage: string
}

export const sections: SectionDef[] = [
  {
    key: 'products',
    label: 'Products',
    singular: 'product',
    description: 'Cosmetic products reported to the CSCP, with brand, company, category, and reporting dates.',
    columns: [
      { key: 'name', label: 'Product', primary: true },
      { key: 'brand', label: 'Brand' },
      { key: 'primaryCategory', label: 'Category' },
      { key: 'chemicalCount', label: 'Chemicals', format: 'number' },
      { key: 'initialReported', label: 'First reported', format: 'date' },
    ],
    searchKeys: ['name', 'brand', 'company', 'cdphId'],
    filter: { key: 'primaryCategory', label: 'Category', allLabel: 'All categories' },
    fields: [
      { key: 'name', label: 'Product name', required: true },
      { key: 'brand', label: 'Brand', required: true },
      { key: 'company', label: 'Company', required: true },
      { key: 'primaryCategory', label: 'Primary category', required: true },
      { key: 'subCategory', label: 'Subcategory' },
      { key: 'initialReported', label: 'Initial report date', type: 'date' },
      { key: 'discontinued', label: 'Discontinued date', type: 'date' },
    ],
    emptyMessage: 'No products match your search or filters.',
  },
  {
    key: 'chemicals',
    label: 'Chemicals',
    singular: 'chemical',
    description: 'Reportable chemical ingredients and the number of distinct products reporting each one.',
    columns: [
      { key: 'name', label: 'Chemical', primary: true },
      { key: 'casNumber', label: 'CAS number' },
      { key: 'productCount', label: 'Products', format: 'number' },
    ],
    searchKeys: ['name', 'casNumber'],
    fields: [
      { key: 'name', label: 'Chemical name', required: true },
      { key: 'casNumber', label: 'CAS number' },
      { key: 'notes', label: 'Notes', type: 'textarea' },
    ],
    emptyMessage: 'No chemicals match your search or filters.',
  },
  {
    key: 'companies',
    label: 'Brands & Companies',
    singular: 'company',
    description: 'Reporting companies with their number of brands and distinct reported products.',
    columns: [
      { key: 'name', label: 'Company', primary: true },
      { key: 'companyId', label: 'CSCP ID' },
      { key: 'brandCount', label: 'Brands', format: 'number' },
      { key: 'productCount', label: 'Products', format: 'number' },
    ],
    searchKeys: ['name', 'companyId'],
    fields: [
      { key: 'name', label: 'Company name', required: true },
      { key: 'brands', label: 'Brand names (comma separated)', type: 'textarea' },
    ],
    emptyMessage: 'No companies match your search or filters.',
  },
  {
    key: 'reports',
    label: 'Chemical Reports',
    singular: 'chemical report',
    description: 'Individual product–chemical report records, including creation, update, and removal dates.',
    columns: [
      { key: 'productName', label: 'Product', primary: true },
      { key: 'chemicalName', label: 'Chemical' },
      { key: 'casNumber', label: 'CAS number' },
      { key: 'createdAt', label: 'Reported', format: 'date' },
      { key: 'removedAt', label: 'Removed', format: 'date' },
    ],
    searchKeys: ['productName', 'chemicalName', 'casNumber', 'cdphId'],
    filter: { key: 'chemicalName', label: 'Chemical', allLabel: 'All chemicals' },
    fields: [
      { key: 'productName', label: 'Product', required: true },
      { key: 'chemicalName', label: 'Chemical', required: true },
      { key: 'casNumber', label: 'CAS number' },
      { key: 'createdAt', label: 'Report date', type: 'date', required: true },
      { key: 'removedAt', label: 'Removal date', type: 'date' },
    ],
    emptyMessage: 'No chemical reports match your search or filters.',
  },
  {
    key: 'activity',
    label: 'Activity Logs',
    singular: 'log entry',
    description: 'An append-only history of every create, update, and delete made through this portal.',
    columns: [
      { key: 'occurredAt', label: 'When', format: 'date', primary: true },
      { key: 'action', label: 'Action' },
      { key: 'entity', label: 'Section' },
      { key: 'recordId', label: 'Record' },
      { key: 'actor', label: 'By' },
    ],
    searchKeys: ['recordId', 'actor', 'entity'],
    filter: { key: 'action', label: 'Action', allLabel: 'All actions' },
    fields: [],
    readOnly: true,
    emptyMessage:
      'No activity recorded yet. Changes will be logged here once the database is connected and records are added, edited, or deleted.',
  },
]

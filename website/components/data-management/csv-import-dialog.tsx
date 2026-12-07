
'use client'

import { useMemo, useState } from 'react'
import { FileSpreadsheet, Upload, X, AlertCircle, CheckCircle2 } from 'lucide-react'

type CsvImportDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const MAX_FILE_SIZE = 5 * 1024 * 1024
const MAX_ROWS = 5000
const MAX_COLUMNS = 50
const MAX_FIELD_LENGTH = 500

const TARGET_FIELDS = [
  { key: 'product_name', label: 'Product Name', required: true },
  { key: 'company_name', label: 'Company Name', required: true },
  { key: 'brand_name', label: 'Brand Name', required: false },
  { key: 'chemical_name', label: 'Chemical Name', required: true },
  { key: 'cas_number', label: 'CAS Number', required: true },
  { key: 'primary_category', label: 'Primary Category', required: false },
  { key: 'subcategory', label: 'Subcategory', required: false },
  { key: 'initial_date_reported', label: 'Initial Date Reported', required: false },
  { key: 'discontinued_date', label: 'Discontinued Date', required: false },
] as const

type TargetKey = (typeof TARGET_FIELDS)[number]['key']
type Mapping = Partial<Record<TargetKey, string>>

type ValidationResult = {
  rowNumber: number
  values: Record<TargetKey, string>
  errors: string[]
}

const REQUIRED_FIELDS = TARGET_FIELDS.filter((field) => field.required)

const ALIASES: Record<TargetKey, string[]> = {
  product_name: ['product', 'productname', 'product_name', 'item', 'itemname'],
  company_name: ['company', 'companyname', 'company_name', 'manufacturer'],
  brand_name: ['brand', 'brandname', 'brand_name'],
  chemical_name: ['chemical', 'chemicalname', 'chemical_name', 'ingredient', 'ingredients'],
  cas_number: ['cas', 'casnumber', 'cas_number', 'casno'],
  primary_category: ['category', 'primarycategory', 'primary_category'],
  subcategory: ['subcategory', 'sub_category', 'subcat'],
  initial_date_reported: ['initialdatereported', 'initial_date_reported', 'reportdate'],
  discontinued_date: ['discontinueddate', 'discontinued_date', 'removeddate'],
}

function normalizeHeader(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '')
}

function normalizeValue(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false

  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    const next = text[i + 1]

    if (char === '"' && quoted && next === '"') {
      cell += '"'
      i++
    } else if (char === '"') {
      quoted = !quoted
    } else if (char === ',' && !quoted) {
      row.push(cell)
      cell = ''
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && next === '\n') i++
      row.push(cell)
      if (row.some((value) => value.trim() !== '')) rows.push(row)
      row = []
      cell = ''
    } else {
      cell += char
    }
  }

  if (quoted) {
    throw new Error('The CSV contains an unclosed quotation mark.')
  }

  row.push(cell)
  if (row.some((value) => value.trim() !== '')) rows.push(row)

  return rows
}

function suggestMapping(headers: string[]): Mapping {
  const result: Mapping = {}

  for (const field of TARGET_FIELDS) {
    const aliases = ALIASES[field.key].map(normalizeHeader)
    const match = headers.find((header) => aliases.includes(normalizeHeader(header)))
    if (match) result[field.key] = match
  }

  return result
}

function isValidCasNumber(value: string) {
  const cas = value.trim()

  if (!/^\d{2,7}-\d{2}-\d$/.test(cas)) return false

  const digits = cas.replace(/-/g, '')
  const checkDigit = Number(digits[digits.length - 1])
  const body = digits.slice(0, -1)

  let sum = 0

  for (let i = 0; i < body.length; i++) {
    sum += Number(body[body.length - 1 - i]) * (i + 1)
  }

  return sum % 10 === checkDigit
}

function isValidDate(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return true

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed)

  if (isoMatch) {
    const year = Number(isoMatch[1])
    const month = Number(isoMatch[2])
    const day = Number(isoMatch[3])
    const date = new Date(Date.UTC(year, month - 1, day))

    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    )
  }

  const usMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed)

  if (usMatch) {
    const month = Number(usMatch[1])
    const day = Number(usMatch[2])
    const year = Number(usMatch[3])
    const date = new Date(Date.UTC(year, month - 1, day))

    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    )
  }

  return false
}

function validateRows(
  headers: string[],
  rows: string[][],
  mapping: Mapping,
): ValidationResult[] {
  const seen = new Set<string>()

  return rows.map((row, index) => {
    const errors: string[] = []
    const values = {} as Record<TargetKey, string>

    if (row.length !== headers.length) {
      errors.push(
        `Expected ${headers.length} columns but found ${row.length}.`,
      )
    }

    for (const field of TARGET_FIELDS) {
      const sourceColumn = mapping[field.key]
      const columnIndex = sourceColumn ? headers.indexOf(sourceColumn) : -1
      const value = columnIndex >= 0 ? (row[columnIndex] ?? '').trim() : ''

      values[field.key] = value

      if (field.required && !value) {
        errors.push(`${field.label} is required.`)
      }

      if (value.length > MAX_FIELD_LENGTH) {
        errors.push(
          `${field.label} exceeds the ${MAX_FIELD_LENGTH}-character limit.`,
        )
      }
    }

    for (const value of row) {
      if (value.length > MAX_FIELD_LENGTH) {
        errors.push(
          `A CSV value exceeds the ${MAX_FIELD_LENGTH}-character limit.`,
        )
        break
      }
    }

    if (values.cas_number && !isValidCasNumber(values.cas_number)) {
      errors.push('CAS Number has an invalid format or check digit.')
    }

    if (
      values.initial_date_reported &&
      !isValidDate(values.initial_date_reported)
    ) {
      errors.push('Initial Date Reported is not a valid supported date.')
    }

    if (
      values.discontinued_date &&
      !isValidDate(values.discontinued_date)
    ) {
      errors.push('Discontinued Date is not a valid supported date.')
    }

    if (
      values.initial_date_reported &&
      values.discontinued_date &&
      isValidDate(values.initial_date_reported) &&
      isValidDate(values.discontinued_date) &&
      new Date(values.discontinued_date).getTime() <
        new Date(values.initial_date_reported).getTime()
    ) {
      errors.push('Discontinued Date cannot be earlier than Initial Date Reported.')
    }

    const duplicateKey = [
      values.product_name,
      values.company_name,
      values.chemical_name,
      values.cas_number,
    ]
      .map(normalizeValue)
      .join('|')

    if (
      values.product_name &&
      values.company_name &&
      values.chemical_name &&
      values.cas_number
    ) {
      if (seen.has(duplicateKey)) {
        errors.push('Duplicate product–chemical combination found in this CSV.')
      } else {
        seen.add(duplicateKey)
      }
    }

    return {
      rowNumber: index + 2,
      values,
      errors: [...new Set(errors)],
    }
  })
}

export function CsvImportDialog({
  open,
  onOpenChange,
}: CsvImportDialogProps) {
  const [fileName, setFileName] = useState('')
  const [headers, setHeaders] = useState<string[]>([])
  const [rows, setRows] = useState<string[][]>([])
  const [mapping, setMapping] = useState<Mapping>({})
  const [error, setError] = useState('')
  const [step, setStep] = useState<'upload' | 'mapping' | 'validation'>('upload')
  const [validationResults, setValidationResults] = useState<ValidationResult[]>([])

  const mappedCount = useMemo(
    () => Object.values(mapping).filter(Boolean).length,
    [mapping],
  )

  const missingRequired = REQUIRED_FIELDS.filter(
    (field) => !mapping[field.key],
  )

  const validCount = validationResults.filter(
    (result) => result.errors.length === 0,
  ).length

  const invalidCount = validationResults.length - validCount

  const previewRows = useMemo(() => {
    return rows.slice(0, 5).map((row) =>
      TARGET_FIELDS.map((field) => {
        const sourceColumn = mapping[field.key]
        const index = sourceColumn ? headers.indexOf(sourceColumn) : -1
        return index >= 0 ? row[index] ?? '' : ''
      }),
    )
  }, [rows, headers, mapping])

  function reset() {
    setFileName('')
    setHeaders([])
    setRows([])
    setMapping({})
    setError('')
    setStep('upload')
    setValidationResults([])
  }

  function close() {
    reset()
    onOpenChange(false)
  }

  async function handleFile(file?: File) {
    setError('')
    if (!file) return

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Please select a CSV file.')
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('The file is too large. Maximum file size is 5 MB.')
      return
    }

    try {
      const text = (await file.text()).replace(/^\uFEFF/, '')
      const parsed = parseCsv(text)

      if (parsed.length < 2) {
        setError('The CSV must contain a header row and at least one data row.')
        return
      }

      const detectedHeaders = parsed[0].map((header) => header.trim())

      if (detectedHeaders.length > MAX_COLUMNS) {
        setError(`The CSV contains more than ${MAX_COLUMNS} columns.`)
        return
      }

      if (detectedHeaders.some((header) => !header)) {
        setError('Every CSV column must have a header.')
        return
      }

      if (
        new Set(detectedHeaders.map(normalizeHeader)).size !==
        detectedHeaders.length
      ) {
        setError('The CSV contains duplicate column names. Please rename them first.')
        return
      }

      if (parsed.length - 1 > MAX_ROWS) {
        setError(
          `The file contains more than ${MAX_ROWS.toLocaleString()} data rows. Please split it into smaller files.`,
        )
        return
      }

      setFileName(file.name)
      setHeaders(detectedHeaders)
      setRows(parsed.slice(1))
      setMapping(suggestMapping(detectedHeaders))
      setValidationResults([])
      setStep('mapping')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'We could not read this file. Please check that it is a valid CSV.',
      )
    }
  }

  function updateMapping(field: TargetKey, value: string) {
    setMapping((current) => ({
      ...current,
      [field]: value || undefined,
    }))
  }

  function runValidation() {
    setError('')

    if (missingRequired.length > 0) {
      setError(
        `Please map all required fields: ${missingRequired
          .map((field) => field.label)
          .join(', ')}.`,
      )
      return
    }

    const results = validateRows(headers, rows, mapping)
    setValidationResults(results)
    setStep('validation')
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="csv-import-title"
        className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-blush bg-card p-5 shadow-xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-rose">
              Data Management
            </p>
            <h2 id="csv-import-title" className="mt-1 font-serif text-3xl">
              Import company data
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Upload your existing CSV and match its columns to our database fields.
            </p>
          </div>

          <button
            type="button"
            onClick={close}
            aria-label="Close import dialog"
            className="rounded-full p-2 text-muted-foreground hover:bg-secondary"
          >
            <X className="size-5" />
          </button>
        </div>

        {step === 'upload' && (
          <div className="mt-7">
            <label
              htmlFor="company-csv-file"
              className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-blush bg-secondary/30 px-6 py-12 text-center transition-colors hover:bg-secondary/60"
            >
              <FileSpreadsheet className="size-10 text-rose" />
              <span className="mt-4 font-medium">
                Choose your company&apos;s CSV file
              </span>
              <span className="mt-1 text-sm text-muted-foreground">
                Existing column names and extra columns are allowed.
              </span>
              <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-rose px-5 py-2.5 text-xs uppercase tracking-wider text-primary-foreground">
                <Upload className="size-4" />
                Select CSV
              </span>
            </label>

            <input
              id="company-csv-file"
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(event) => handleFile(event.target.files?.[0])}
            />

            <p className="mt-3 text-center text-xs text-muted-foreground">
              CSV files only · Maximum 5 MB · 5,000 rows · 50 columns · 500 characters per field
            </p>
          </div>
        )}

        {step === 'mapping' && (
          <div className="mt-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-secondary/50 p-3">
              <div className="flex items-center gap-2 text-sm">
                <FileSpreadsheet className="size-5 text-rose" />
                <span className="font-medium">{fileName}</span>
              </div>
              <button
                type="button"
                onClick={reset}
                className="text-xs text-rose underline underline-offset-4"
              >
                Choose another file
              </button>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-medium">Match your CSV columns</h3>
                <span className="text-xs text-muted-foreground">
                  {headers.length} detected columns · {rows.length} data rows
                </span>
              </div>

              <p className="mt-1 text-sm text-muted-foreground">
                Review the suggested matches before continuing. Unmapped extra columns will not be imported.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {TARGET_FIELDS.map((field) => (
                  <label key={field.key} className="block">
                    <span className="mb-1.5 flex items-center gap-2 text-sm font-medium">
                      {field.label}
                      {field.required ? (
                        <span className="text-xs text-rose">Required</span>
                      ) : (
                        <span className="text-xs text-muted-foreground">Optional</span>
                      )}
                    </span>

                    <select
                      value={mapping[field.key] ?? ''}
                      onChange={(event) =>
                        updateMapping(field.key, event.target.value)
                      }
                      className="h-10 w-full rounded-xl border border-blush bg-card px-3 text-sm"
                    >
                      <option value="">Do not import this field</option>
                      {headers.map((header) => (
                        <option key={header} value={header}>
                          {header}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-medium">Mapped data preview</h3>
                <span className="text-xs text-muted-foreground">
                  First {previewRows.length} of {rows.length} rows
                </span>
              </div>

              <div className="mt-3 overflow-x-auto rounded-xl border border-blush">
                <table className="w-full min-w-[700px] text-left text-xs">
                  <thead className="bg-secondary/70">
                    <tr>
                      {TARGET_FIELDS.filter((field) => mapping[field.key]).map(
                        (field) => (
                          <th key={field.key} className="px-3 py-3 font-medium">
                            {field.label}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-blush/60">
                    {previewRows.map((row, rowIndex) => (
                      <tr key={rowIndex}>
                        {row.map((value, columnIndex) => {
                          const field = TARGET_FIELDS[columnIndex]
                          if (!mapping[field.key]) return null

                          return (
                            <td
                              key={field.key}
                              className="max-w-48 truncate px-3 py-3"
                            >
                              {value || '—'}
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-xl bg-secondary/50 p-3 text-sm">
              <p>
                <strong>{mappedCount}</strong> of {TARGET_FIELDS.length} fields mapped.
              </p>

              {missingRequired.length > 0 ? (
                <p className="mt-1 text-rose">
                  Required fields still missing:{' '}
                  {missingRequired.map((field) => field.label).join(', ')}.
                </p>
              ) : (
                <p className="mt-1 text-muted-foreground">
                  All required fields are mapped. You can proceed to validation.
                </p>
              )}
            </div>
          </div>
        )}

        {step === 'validation' && (
          <div className="mt-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-secondary/50 p-3">
              <div className="flex items-center gap-2 text-sm">
                <FileSpreadsheet className="size-5 text-rose" />
                <span className="font-medium">{fileName}</span>
              </div>
              <span className="text-xs text-muted-foreground">
                {validationResults.length.toLocaleString()} rows checked
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-blush p-4">
                <p className="text-xs text-muted-foreground">Total rows</p>
                <p className="mt-1 text-2xl font-semibold">
                  {validationResults.length.toLocaleString()}
                </p>
              </div>

              <div className="rounded-xl border border-green-200 bg-green-50/50 p-4">
                <p className="flex items-center gap-2 text-xs text-green-700">
                  <CheckCircle2 className="size-4" />
                  Valid rows
                </p>
                <p className="mt-1 text-2xl font-semibold text-green-700">
                  {validCount.toLocaleString()}
                </p>
              </div>

              <div className="rounded-xl border border-red-200 bg-red-50/50 p-4">
                <p className="flex items-center gap-2 text-xs text-red-700">
                  <AlertCircle className="size-4" />
                  Rows with errors
                </p>
                <p className="mt-1 text-2xl font-semibold text-red-700">
                  {invalidCount.toLocaleString()}
                </p>
              </div>
            </div>

            <div>
              <h3 className="font-medium">Validation results</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Review the errors below. No records have been saved to the database yet.
              </p>

              <div className="mt-3 max-h-80 overflow-auto rounded-xl border border-blush">
                <table className="w-full min-w-[650px] text-left text-xs">
                  <thead className="sticky top-0 bg-secondary">
                    <tr>
                      <th className="px-3 py-3">CSV Row</th>
                      <th className="px-3 py-3">Product</th>
                      <th className="px-3 py-3">Chemical</th>
                      <th className="px-3 py-3">Status / Errors</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-blush/60">
                    {validationResults.map((result) => (
                      <tr key={result.rowNumber}>
                        <td className="px-3 py-3">{result.rowNumber}</td>
                        <td className="max-w-40 truncate px-3 py-3">
                          {result.values.product_name || '—'}
                        </td>
                        <td className="max-w-40 truncate px-3 py-3">
                          {result.values.chemical_name || '—'}
                        </td>
                        <td className="px-3 py-3">
                          {result.errors.length === 0 ? (
                            <span className="text-green-700">Valid</span>
                          ) : (
                            <ul className="list-inside list-disc space-y-1 text-red-700">
                              {result.errors.map((item, index) => (
                                <li key={index}>{item}</li>
                              ))}
                            </ul>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <p className="rounded-xl bg-secondary/50 p-3 text-xs text-muted-foreground">
              Validation currently checks the uploaded file only. Database duplicate checks, record matching, and saving will be implemented in the next stage.
            </p>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-rose/10 p-3 text-sm text-rose">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-blush pt-5">
          <button
            type="button"
            onClick={close}
            className="rounded-full border border-blush px-5 py-2.5 text-xs uppercase tracking-wider"
          >
            Cancel
          </button>

          {step === 'mapping' && (
            <button
              type="button"
              disabled={missingRequired.length > 0}
              onClick={runValidation}
              className="rounded-full bg-rose px-5 py-2.5 text-xs uppercase tracking-wider text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              Validate CSV
            </button>
          )}

          {step === 'validation' && (
            <>
              <button
                type="button"
                onClick={() => setStep('mapping')}
                className="rounded-full border border-blush px-5 py-2.5 text-xs uppercase tracking-wider"
              >
                Back to mapping
              </button>
              <button
                type="button"
                disabled={invalidCount > 0 || validCount === 0}
                onClick={() =>
                  setError('Validation passed. Database import will be implemented in the next stage.')
                }
                className="rounded-full bg-rose px-5 py-2.5 text-xs uppercase tracking-wider text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40"
              >
                Continue
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

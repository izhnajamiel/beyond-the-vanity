
'use client'

import { useMemo, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Inbox,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import type { ManagedRecord, RecordOrigin } from '@/lib/data/management-types'
import { cn } from '@/lib/utils'
import { OriginBadge, fmtNumber, formatCell } from './origin-badge'
import {
  DeleteRecordDialog,
  RecordFormDialog,
  ViewRecordDialog,
} from './record-dialogs'
import { CsvImportDialog } from './csv-import-dialog'
import type { SectionDef } from './sections'

const PAGE_SIZE = 10

const selectClass =
  'h-9 rounded-full border border-blush bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-rose'

function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string
  onClick?: () => void
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex size-8 items-center justify-center rounded-full text-rose transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:text-muted-foreground/50 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  )
}

export function ManagementSection({
  section,
  records,
  readOnly,
}: {
  section: SectionDef
  records: ManagedRecord[]
  readOnly: boolean
}) {
  const canEdit = !readOnly && !section.readOnly

  const [query, setQuery] = useState('')
  const [origin, setOrigin] = useState<'all' | RecordOrigin>('all')
  const [filterValue, setFilterValue] = useState('all')
  const [page, setPage] = useState(0)
  const [viewingId, setViewingId] = useState<string | null>(null)
  const viewing = records.find((record) => record.id === viewingId) ?? null
  const [editing, setEditing] = useState<ManagedRecord | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [deleting, setDeleting] = useState<ManagedRecord | null>(null)
  const [csvImportOpen, setCsvImportOpen] = useState(false)

  const filterOptions = useMemo(() => {
    if (!section.filter) return []

    const key = section.filter.key

    return [
      ...new Set(
        records
          .map((r) => r[key])
          .filter(
            (v): v is string =>
              typeof v === 'string' && v !== '',
          ),
      ),
    ].sort()
  }, [records, section.filter])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()

    return records.filter((r) => {
      if (origin !== 'all' && r.origin !== origin) return false

      if (
        section.filter &&
        filterValue !== 'all' &&
        r[section.filter.key] !== filterValue
      ) {
        return false
      }

      if (!q) return true

      return section.searchKeys.some((k) =>
        String(r[k] ?? '').toLowerCase().includes(q),
      )
    })
  }, [records, query, origin, filterValue, section])

  const pageCount = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE),
  )

  const current = Math.min(page, pageCount - 1)

  const visible = filtered.slice(
    current * PAGE_SIZE,
    current * PAGE_SIZE + PAGE_SIZE,
  )

  const resetPage = () => setPage(0)

  return (
    <section
      aria-labelledby={`${section.key}-title`}
      className="rounded-[1.75rem] border border-blush bg-card p-5 sm:p-7"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h2
            id={`${section.key}-title`}
            className="font-serif text-3xl"
          >
            {section.label}
          </h2>

          <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">
            {section.description}
          </p>
        </div>

        {canEdit && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {section.key === 'products' && (
              <button
                type="button"
                onClick={() => setCsvImportOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-rose px-5 py-2.5 text-xs uppercase tracking-[0.22em] text-rose transition-colors hover:bg-secondary"
              >
                <Upload
                  className="size-3.5"
                  aria-hidden="true"
                />
                Import CSV
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setEditing(null)
                setFormOpen(true)
              }}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-rose px-5 py-2.5 text-xs uppercase tracking-[0.22em] text-primary-foreground transition-colors hover:bg-rose/85"
            >
              <Plus
                className="size-3.5"
                aria-hidden="true"
              />
              Add {section.singular}
            </button>
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative flex-1 sm:min-w-56">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />

          <Input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              resetPage()
            }}
            placeholder={`Search ${section.label.toLowerCase()}…`}
            aria-label={`Search ${section.label}`}
            className="h-9 rounded-full border-blush bg-card pl-9"
          />
        </div>

        <select
          aria-label="Filter by origin"
          value={origin}
          onChange={(e) => {
            setOrigin(e.target.value as typeof origin)
            resetPage()
          }}
          className={selectClass}
        >
          <option value="all">All origins</option>
          <option value="cscp_import">CSCP imported</option>
          <option value="company_entered">Company entered</option>
        </select>

        {section.filter && (
          <select
            aria-label={`Filter by ${section.filter.label}`}
            value={filterValue}
            onChange={(e) => {
              setFilterValue(e.target.value)
              resetPage()
            }}
            className={cn(
              selectClass,
              'max-w-full sm:max-w-64',
            )}
          >
            <option value="all">
              {section.filter.allLabel}
            </option>

            {filterOptions.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-blush bg-secondary/40 px-6 py-12 text-center">
          <Inbox
            className="size-8 text-rose"
            aria-hidden="true"
          />

          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            {records.length === 0
              ? section.emptyMessage
              : `No ${section.label.toLowerCase()} match your search or filters.`}
          </p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-blush">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">
              {section.label}
            </caption>

            <thead className="bg-secondary/70 text-[11px] uppercase tracking-[0.18em] text-secondary-foreground">
              <tr>
                {section.columns.map((c) => (
                  <th
                    key={c.key}
                    scope="col"
                    className={cn(
                      'px-4 py-3 font-normal',
                      c.format === 'number' && 'text-right',
                    )}
                  >
                    {c.label}
                  </th>
                ))}

                <th
                  scope="col"
                  className="px-4 py-3 font-normal"
                >
                  Origin
                </th>

                <th
                  scope="col"
                  className="px-4 py-3 text-right font-normal"
                >
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-blush/60">
              {visible.map((r) => {
                const locked = r.origin === 'cscp_import'

                return (
                  <tr
                    key={r.id}
                    className="align-top transition-colors hover:bg-secondary/30"
                  >
                    {section.columns.map((c) => (
                      <td
                        key={c.key}
                        className={cn(
                          'px-4 py-3',
                          c.primary &&
                            'max-w-xs font-normal text-foreground',
                          !c.primary &&
                            'text-muted-foreground',
                          c.format === 'number' &&
                            'text-right tabular-nums',
                        )}
                      >
                        {formatCell(r[c.key], c.format)}
                      </td>
                    ))}

                    <td className="px-4 py-3">
                      <OriginBadge origin={r.origin} />
                    </td>

                    <td className="px-4 py-2">
                      <div className="flex justify-end gap-0.5">
                        <IconButton
                          label={`View ${section.singular}`}
                          onClick={() => setViewingId(r.id)}
                        >
                          <Eye
                            className="size-4"
                            aria-hidden="true"
                          />
                        </IconButton>

                        {canEdit &&
                          (locked ? (
                            <span
                              className="flex size-8 items-center justify-center text-muted-foreground/70"
                              title="Imported source record — read-only"
                            >
                              <Lock
                                className="size-3.5"
                                aria-hidden="true"
                              />

                              <span className="sr-only">
                                Imported source record, read-only
                              </span>
                            </span>
                          ) : (
                            <>
                              <IconButton
                                label={`Edit ${section.singular}`}
                                onClick={() => {
                                  setEditing(r)
                                  setFormOpen(true)
                                }}
                              >
                                <Pencil
                                  className="size-4"
                                  aria-hidden="true"
                                />
                              </IconButton>

                              <IconButton
                                label={`Delete ${section.singular}`}
                                onClick={() => setDeleting(r)}
                              >
                                <Trash2
                                  className="size-4"
                                  aria-hidden="true"
                                />
                              </IconButton>
                            </>
                          ))}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <p aria-live="polite">
          Showing{' '}
          {filtered.length === 0
            ? 0
            : current * PAGE_SIZE + 1}
          –
          {Math.min(
            (current + 1) * PAGE_SIZE,
            filtered.length,
          )}{' '}
          of {fmtNumber.format(filtered.length)}
        </p>

        {pageCount > 1 && (
          <div className="flex items-center gap-1">
            <IconButton
              label="Previous page"
              onClick={() => setPage(current - 1)}
              disabled={current === 0}
            >
              <ChevronLeft
                className="size-4"
                aria-hidden="true"
              />
            </IconButton>

            <span className="px-2 tabular-nums">
              {current + 1} / {pageCount}
            </span>

            <IconButton
              label="Next page"
              onClick={() => setPage(current + 1)}
              disabled={current >= pageCount - 1}
            >
              <ChevronRight
                className="size-4"
                aria-hidden="true"
              />
            </IconButton>
          </div>
        )}
      </div>

      <ViewRecordDialog
        record={viewing}
        section={section}
        onOpenChange={(o) => !o && setViewingId(null)}
      />

      {canEdit && (
        <>
          <RecordFormDialog
            open={formOpen}
            section={section}
            record={editing}
            onOpenChange={setFormOpen}
          />

          <DeleteRecordDialog
            record={deleting}
            section={section}
            onOpenChange={(o) => !o && setDeleting(null)}
          />

          {section.key === 'products' && (
            <CsvImportDialog
              open={csvImportOpen}
              onOpenChange={setCsvImportOpen}
            />
          )}
        </>
      )}
    </section>
  )
}

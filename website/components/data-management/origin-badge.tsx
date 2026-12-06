
import { Building2, Database, Lock } from 'lucide-react'
import type { RecordOrigin } from '@/lib/data/management-types'
import { cn } from '@/lib/utils'

export function OriginBadge({
  origin,
  className,
}: {
  origin: RecordOrigin
  className?: string
}) {
  const imported = origin === 'cscp_import'

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] uppercase tracking-[0.18em]',
        imported
          ? 'bg-rose text-primary-foreground'
          : 'border border-dashed border-rose text-rose',
        className,
      )}
    >
      {imported ? (
        <Database className="size-3" aria-hidden="true" />
      ) : (
        <Building2 className="size-3" aria-hidden="true" />
      )}

      {imported ? 'CSCP import' : 'Company entered'}

      {imported && (
        <Lock className="size-2.5" aria-label="read-only" />
      )}
    </span>
  )
}

export const fmtNumber = new Intl.NumberFormat('en-US')

const fmtDate = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

export function formatCell(
  value: string | number | null | undefined,
  format?: 'number' | 'date',
) {
  if (value === null || value === undefined || value === '') {
    return '—'
  }

  if (format === 'number' && typeof value === 'number') {
    return fmtNumber.format(value)
  }

  if (format === 'date' && typeof value === 'string') {
    // Hide invalid placeholder dates from the display
    if (
      value.startsWith('1899-') ||
      value.startsWith('0000-')
    ) {
      return '—'
    }

    const d = new Date(value)

    return Number.isNaN(d.getTime())
      ? '—'
      : fmtDate.format(d)
  }

  return String(value)
}

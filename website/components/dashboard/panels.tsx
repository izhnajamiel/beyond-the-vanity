
'use client'

import type { NamedCount } from '@/lib/data/cscp-summary'
import { cn } from '@/lib/utils'

const fmt = new Intl.NumberFormat('en-US')

export function Panel({
  title,
  description,
  children,
  className,
}: {
  title: string
  description?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn('rounded-[1.75rem] border border-blush bg-card p-6 sm:p-7', className)}>
      <h2 className="font-serif text-2xl text-foreground">{title}</h2>
      {description && (
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
      <div className="mt-5">{children}</div>
    </section>
  )
}

export function KpiCard({
  label,
  value,
  note,
  onClick,
}: {
  label: string
  value: string
  note?: string
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className="w-full rounded-3xl text-left transition hover:-translate-y-1 hover:ring-2 hover:ring-rose/50 disabled:cursor-default disabled:hover:translate-y-0 disabled:hover:ring-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose"
    >
      <div className="flex flex-col-reverse justify-end rounded-3xl bg-secondary p-5">
        <dt className="mt-1 text-[11px] uppercase tracking-[0.22em] text-secondary-foreground/80">
          {label}
          {note && (
            <span className="mt-1 block normal-case tracking-normal text-muted-foreground">
              {note}
            </span>
          )}
        </dt>
        <dd className="font-serif text-3xl text-rose sm:text-4xl">{value}</dd>
      </div>
    </button>
  )
}

export function RankedBars({
  items,
  unit,
  onSelect,
}: {
  items: NamedCount[]
  unit: string
  onSelect?: (item: NamedCount) => void
}) {
  const max = Math.max(...items.map((i) => i.count), 1)

  return (
    <ol className="space-y-4">
      {items.map((item, idx) => (
        <li key={item.name}>
          <button
            type="button"
            onClick={() => onSelect?.(item)}
            disabled={!onSelect}
            className={cn(
              'w-full rounded-lg text-left',
              onSelect && 'cursor-pointer transition hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose',
            )}
          >
            <div className="flex items-baseline justify-between gap-4 text-sm">
              <span className="flex min-w-0 items-baseline gap-3">
                <span className="font-serif text-rose">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{item.name}</span>
              </span>
              <span className="shrink-0 tabular-nums text-muted-foreground">
                {fmt.format(item.count)} <span className="sr-only">{unit}</span>
              </span>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-secondary" aria-hidden="true">
              <div
                className="h-full rounded-full bg-rose"
                style={{ width: `${Math.max((item.count / max) * 100, 1.5)}%` }}
              />
            </div>
          </button>
        </li>
      ))}
    </ol>
  )
}

'use client'

import { useState } from 'react'
import type { EntityKey, ManagedRecord } from '@/lib/data/management-types'
import { cn } from '@/lib/utils'
import { ManagementSection } from './management-section'
import { sections } from './sections'

export function ManagementWorkspace({
  records,
  readOnly,
}: {
  records: Record<EntityKey, ManagedRecord[]>
  readOnly: boolean
}) {
  const [active, setActive] = useState<EntityKey>('products')
  const section = sections.find((s) => s.key === active) ?? sections[0]

  return (
    <div>
      <div
        role="tablist"
        aria-label="Management sections"
        className="flex gap-2 overflow-x-auto pb-2 sm:flex-wrap sm:justify-center"
      >
        {sections.map((s) => {
          const selected = s.key === active
          return (
            <button
              key={s.key}
              type="button"
              role="tab"
              id={`tab-${s.key}`}
              aria-selected={selected}
              aria-controls={`panel-${s.key}`}
              onClick={() => setActive(s.key)}
              className={cn(
                'shrink-0 rounded-full border px-5 py-2 text-xs uppercase tracking-[0.22em] transition-colors',
                selected
                  ? 'border-rose bg-rose text-primary-foreground'
                  : 'border-rose/50 text-rose hover:bg-secondary',
              )}
            >
              {s.label}
              <span className={cn('ml-2 tabular-nums', selected ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
                {records[s.key].length}
              </span>
            </button>
          )
        })}
      </div>

      <div role="tabpanel" id={`panel-${section.key}`} aria-labelledby={`tab-${section.key}`} className="mt-6">
        <ManagementSection key={section.key} section={section} records={records[section.key]} readOnly={readOnly} />
      </div>
    </div>
  )
}

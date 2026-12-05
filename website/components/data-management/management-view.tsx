'use client'

import { Database, FlaskConical } from 'lucide-react'
import { KpiCard } from '@/components/dashboard/panels'
import { PinkDivider, ScriptTitle } from '@/components/site/ornaments'
import type { ManagementData } from '@/lib/data/management-types'
import { useLiveData } from '@/lib/data/use-live-data'
import { ManagementWorkspace } from './management-workspace'
import { fmtNumber } from './origin-badge'

export function ManagementView({ snapshot }: { snapshot: ManagementData }) {
  const { data, source } = useLiveData('/api/vanity/management', snapshot)
  const live = source === 'live' && data.database.connected
  const dataSource = live ? 'live' : source === 'loading' ? 'loading' : 'snapshot'
  const title = live ? 'Live database · Read-only' : 'Snapshot preview · Read-only'
  const SourceIcon = live ? Database : FlaskConical

  return (
    <div className="mx-auto max-w-6xl px-5 pt-14">
      <header className="text-center">
        <ScriptTitle className="text-6xl sm:text-7xl">Data Management</ScriptTitle>
        <p className="mx-auto mt-5 max-w-2xl text-pretty leading-relaxed text-muted-foreground">
          Browse cosmetic products, companies, brands, and chemical reports from the California Safe Cosmetics Program.
        </p>
        <PinkDivider className="mx-auto mt-8 max-w-md" />
      </header>

      <div
        role="status"
        data-data-source={dataSource}
        className="mt-8 flex flex-col gap-3 rounded-2xl border border-rose/50 bg-secondary/60 p-5 text-sm leading-relaxed sm:flex-row sm:items-start"
      >
        <SourceIcon className="size-5 shrink-0 text-rose" aria-hidden="true" />
        <div>
          <p className="font-medium text-rose">{title}</p>
          <p>{source === 'loading' ? 'Checking the live database…' : data.database.message}</p>
          <p className="mt-1 text-muted-foreground">{data.snapshot.sampleNote}</p>
        </div>
      </div>

      <section aria-labelledby="dm-summary" className="mt-10">
        <h2 id="dm-summary" className="sr-only">
          Record summary
        </h2>
        <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <KpiCard label="Products" value={fmtNumber.format(data.totals.products)} />
          <KpiCard label="Chemicals" value={fmtNumber.format(data.totals.chemicals)} />
          <KpiCard label="Companies" value={fmtNumber.format(data.totals.companies)} />
          <KpiCard label="Chemical reports" value={fmtNumber.format(data.totals.reports)} />
        </dl>
        <p className="mt-3 text-center text-xs text-muted-foreground">
          {live ? 'Database totals for' : 'Full snapshot totals for'} {data.snapshot.file}.
        </p>
      </section>

      <div className="mt-12">
        <ManagementWorkspace
          readOnly
          records={{
            products: data.products,
            chemicals: data.chemicals,
            companies: data.companies,
            reports: data.reports,
            activity: data.activity,
          }}
        />
      </div>
    </div>
  )
}

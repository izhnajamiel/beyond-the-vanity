'use client'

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

  return (
    <div data-data-source={dataSource} className="mx-auto max-w-6xl px-5 pt-14">
      <header className="text-center">
        <ScriptTitle className="text-6xl sm:text-7xl">Data Management</ScriptTitle>
        <p className="mx-auto mt-5 max-w-2xl text-pretty leading-relaxed text-muted-foreground">
          Browse cosmetic products, companies, brands, and chemical reports from the California Safe Cosmetics Program.
        </p>
        <PinkDivider className="mx-auto mt-8 max-w-md" />
      </header>

      {dataSource === 'snapshot' && (
        <p role="status" className="mt-8 text-center text-sm text-muted-foreground">
          Showing the CSCP snapshot.
        </p>
      )}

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

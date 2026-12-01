import type { Metadata } from 'next'
import { FlaskConical } from 'lucide-react'
import { KpiCard } from '@/components/dashboard/panels'
import { ManagementWorkspace } from '@/components/data-management/management-workspace'
import { OriginBadge, fmtNumber } from '@/components/data-management/origin-badge'
import { PinkDivider, ScriptTitle } from '@/components/site/ornaments'
import { getManagementData } from '@/lib/data/management'

export const metadata: Metadata = {
  title: 'Data Management',
  description: 'Organize cosmetic product, company, brand, and chemical reporting records.',
}

export default async function DataManagementPage() {
  const data = await getManagementData()

  return (
    <div className="mx-auto max-w-6xl px-5 pt-14">
      <header className="text-center">
        <ScriptTitle className="text-6xl sm:text-7xl">Data Management</ScriptTitle>
        <p className="mx-auto mt-5 max-w-2xl text-pretty leading-relaxed text-muted-foreground">
          This portal organizes cosmetic product, company, brand, and chemical reporting information — keeping the
          original California Safe Cosmetics Program records intact alongside company-entered additions.
        </p>
        <PinkDivider className="mx-auto mt-8 max-w-md" />
      </header>

      {!data.database.connected && (
        <div
          role="status"
          className="mt-8 flex flex-col gap-3 rounded-2xl border border-rose/50 bg-secondary/60 p-5 text-sm leading-relaxed sm:flex-row sm:items-start"
        >
          <FlaskConical className="size-5 shrink-0 text-rose" aria-hidden="true" />
          <div>
            <p>
              <strong className="font-medium text-rose">Prototype — changes are not saved. </strong>
              {data.database.message}
            </p>
            <p className="mt-1 text-muted-foreground">{data.snapshot.sampleNote}</p>
          </div>
        </div>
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
        <p className="mt-3 text-center text-xs text-muted-foreground">
          Totals from the full CSCP file ({data.snapshot.file}).
        </p>
      </section>

      <section aria-labelledby="dm-origins" className="mt-10 grid gap-4 sm:grid-cols-2">
        <h2 id="dm-origins" className="sr-only">
          Record origins
        </h2>
        <div className="rounded-2xl border border-blush bg-card p-5">
          <OriginBadge origin="cscp_import" />
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Imported from the CSCP open data file and preserved exactly as published. These records are read-only and
            cannot be edited or deleted from this portal.
          </p>
        </div>
        <div className="rounded-2xl border border-dashed border-rose/50 bg-card p-5">
          <OriginBadge origin="company_entered" />
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Added by a company through this portal. Stored separately from source data, editable, and every change is
            written to the activity log.
          </p>
        </div>
      </section>

      <div className="mt-12">
        <ManagementWorkspace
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

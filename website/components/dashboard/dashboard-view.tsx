'use client'

import { Suspense, type ReactNode } from 'react'
import { useSearchParams } from 'next/navigation'
import { DashboardFilters } from '@/components/dashboard/dashboard-filters'
import { DashboardInteractive } from '@/components/dashboard/dashboard-interactive'
import { DashboardDataSource } from '@/components/site/dashboard-data-source'
import { PillHeading, PillLink, PinkDivider, ScriptTitle } from '@/components/site/ornaments'
import type { DashboardSummary } from '@/lib/data/cscp-summary'
import { useLiveData, type DataSource } from '@/lib/data/use-live-data'
import { siteConfig } from '@/lib/site-config'

const pct = (n: number, d: number) => `${((n / d) * 100).toFixed(1)}%`
const apiPath = '/api/vanity/dashboard'
const filterNames = ['year', 'category', 'brand', 'company']
const emptyOptions = { years: [], categories: [], brands: [], companies: [] }

export function DashboardView({ snapshot }: { snapshot: DashboardSummary }) {
  return (
    <Suspense fallback={<DashboardContent summary={snapshot} source="loading" />}>
      <LiveDashboard snapshot={snapshot} />
    </Suspense>
  )
}

function LiveDashboard({ snapshot }: { snapshot: DashboardSummary }) {
  const search = useSearchParams()
  const filters = new URLSearchParams()
  for (const name of filterNames) {
    const value = search.get(name)
    if (value) filters.set(name, value)
  }
  const query = filters.toString()
  const endpoint = query ? `${apiPath}?${query}` : apiPath
  const options = useLiveData<Parameters<typeof DashboardFilters>[0]>(`${apiPath}?options=1`, emptyOptions)

  return (
    <DashboardResults
      key={endpoint}
      endpoint={endpoint}
      snapshot={snapshot}
      filtered={Boolean(query)}
      filterPanel={options.source === 'live' && <DashboardFilters {...options.data} />}
    />
  )
}

function DashboardResults({ endpoint, snapshot, filtered, filterPanel }: {
  endpoint: string
  snapshot: DashboardSummary
  filtered: boolean
  filterPanel: ReactNode
}) {
  const { data, source } = useLiveData(endpoint, snapshot)
  return (
    <DashboardContent
      summary={data}
      source={source}
      filtered={filtered}
      filterPanel={filterPanel}
    />
  )
}

function DashboardContent({ summary: s, source, filtered = false, filterPanel }: {
  summary: DashboardSummary
  source: DataSource
  filtered?: boolean
  filterPanel?: ReactNode
}) {
  const t = s.totals
  const singleChem = s.chemicalsPerProduct.find((c) => c.name === '1')?.count ?? 0
  const [topChemical] = s.topChemicals
  const [topCategory] = s.categories
  const startYear = s.reportingWindow.start.slice(0, 4)
  const endYear = s.reportingWindow.end.slice(0, 4)
  const ready = !filtered || source === 'live'

  const observations = t.products > 0
    ? [
        topChemical && `${topChemical.name} is reported in ${pct(topChemical.count, t.products)} of reported products.`,
        topCategory && `${topCategory.name} products make up ${pct(topCategory.count, t.products)} of all reported products.`,
        `${pct(singleChem, t.products)} of reported products list exactly one reportable chemical.`,
        `${pct(t.discontinuedProducts, t.products)} of reported products carry a discontinuation date.`,
      ].filter((observation): observation is string => Boolean(observation))
    : []

  return (
    <div className="mx-auto max-w-6xl px-5 pt-14">
      <header className="text-center">
        <ScriptTitle className="text-6xl sm:text-7xl">Insights Dashboard</ScriptTitle>
        <p className="mx-auto mt-5 max-w-2xl text-pretty text-sm uppercase tracking-[0.25em] text-foreground/75">
          Chemical reporting patterns · CSCP {ready && startYear && [startYear, endYear].filter(Boolean).join('–')}
        </p>
        <PinkDivider className="mx-auto mt-8 max-w-md" />
      </header>

      {!filtered && <DashboardDataSource source={source} className="mt-4 text-center text-xs text-muted-foreground" />}
      {filterPanel && <div className="mt-8">{filterPanel}</div>}

      <div className="mt-8 rounded-2xl border border-rose/40 bg-secondary/60 p-5 text-sm leading-relaxed">
        <strong className="font-medium text-rose">Reading these figures: </strong>
        Counts describe what companies reported to the California Safe Cosmetics Program. A reported ingredient is not
        proof that a product is unsafe — reports do not capture concentration, form, or exposure. Product counts are
        distinct products (CDPH IDs); one product may report several chemicals.
      </div>

      {ready ? <DashboardInteractive summary={s} /> : (
        <p role="status" className="mt-10 text-center text-muted-foreground">
          {source === 'loading' ? 'Loading filtered results…' : 'Unable to load filtered results.'}
        </p>
      )}

      {ready && <section aria-labelledby="obs-heading" className="mt-16">
        <PillHeading id="obs-heading">Descriptive Observations</PillHeading>
        <ul className="mx-auto mt-8 grid max-w-4xl gap-4 sm:grid-cols-2">
          {observations.map((o) => (
            <li key={o} className="rounded-3xl bg-secondary p-6 font-serif text-lg leading-snug italic">
              {o}
            </li>
          ))}
        </ul>
        {observations.length === 0 && (
          <p className="mt-8 text-center text-sm text-muted-foreground">The dataset contains no reported products.</p>
        )}
        <p className="mx-auto mt-6 max-w-3xl text-center text-xs leading-relaxed text-muted-foreground">
          Observations are calculated directly from the dataset and describe reporting frequency only. They are not safety
          classifications. Source: {siteConfig.dataset.name}, {siteConfig.dataset.publisher}.
        </p>
      </section>}

      <section aria-labelledby="bi-heading" className="mt-16 rounded-[2rem] border border-blush bg-card p-8 text-center">
        <h2 id="bi-heading" className="font-script text-4xl text-rose sm:text-5xl">
          The Full BI Dashboard
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          This page summarizes headline metrics. The interactive Business Intelligence dashboard remains the project&apos;s
          primary analytical deliverable, with filtering and drill-down across chemicals, brands, and categories.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {siteConfig.biDashboardUrl ? (
            <PillLink href={siteConfig.biDashboardUrl} external variant="solid">
              Open BI Dashboard
            </PillLink>
          ) : (
            <span className="rounded-full border border-dashed border-rose/50 px-7 py-2.5 text-xs uppercase tracking-[0.25em] text-muted-foreground">
              BI dashboard link coming soon
            </span>
          )}
          <PillLink href={siteConfig.dataset.portalUrl} external>
            Data Source
          </PillLink>
        </div>
      </section>
    </div>
  )
}

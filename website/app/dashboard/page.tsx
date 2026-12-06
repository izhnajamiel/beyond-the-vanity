
import type { Metadata } from 'next'
import { CategoryBarChart, DistributionChart, YearTrendChart } from '@/components/dashboard/charts'
import { DashboardFilters } from '@/components/dashboard/dashboard-filters'
import { KpiCard, Panel, RankedBars } from '@/components/dashboard/panels'
import { PillHeading, PinkDivider, ScriptTitle } from '@/components/site/ornaments'
import {
  getDashboardFilterOptions,
  getDashboardSummary,
} from '@/lib/data/repository'
import { siteConfig } from '@/lib/site-config'

export const metadata: Metadata = {
  title: 'Dashboard',
  description: 'Interactive reporting insights from the California Safe Cosmetics Program dataset.',
}

const fmt = new Intl.NumberFormat('en-US')
const pct = (n: number, d: number) =>
  d > 0 ? `${((n / d) * 100).toFixed(1)}%` : '0.0%'

type DashboardPageProps = {
  searchParams: Promise<{
    year?: string
    category?: string
    brand?: string
    company?: string
  }>
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const params = await searchParams

  const filters = {
    year: params.year,
    category: params.category ? Number(params.category) : undefined,
    brand: params.brand ? Number(params.brand) : undefined,
    company: params.company ? Number(params.company) : undefined,
  }

  const [s, options] = await Promise.all([
    getDashboardSummary(filters),
    getDashboardFilterOptions(),
  ])

  const t = s.totals
  const singleChem =
    s.chemicalsPerProduct.find((c) => c.name === '1')?.count ?? 0

  const observations = [
    s.topChemicals.length
      ? `${s.topChemicals[0].name} is reported in ${pct(
          s.topChemicals[0].count,
          t.products,
        )} of the selected products.`
      : 'No chemical reporting records match the selected filters.',
    s.categories.length
      ? `${s.categories[0].name} is the largest category in the selected results.`
      : 'No product categories match the selected filters.',
    `${pct(singleChem, t.products)} of selected products list exactly one reportable chemical.`,
    `${pct(t.discontinuedProducts, t.products)} of selected products have a recorded discontinuation date.`,
  ]

  return (
    <div className="mx-auto max-w-6xl px-5 pt-14">
      <header className="text-center">
        <ScriptTitle className="text-6xl sm:text-7xl">
          Insights Dashboard
        </ScriptTitle>
        <p className="mx-auto mt-5 max-w-2xl text-pretty text-sm uppercase tracking-[0.25em] text-foreground/75">
          Chemical reporting patterns · CSCP{' '}
          {s.reportingWindow.start
            ? s.reportingWindow.start.slice(0, 4)
            : '—'}
          {'–'}
          {s.reportingWindow.end
            ? s.reportingWindow.end.slice(0, 4)
            : '—'}
        </p>
        <PinkDivider className="mx-auto mt-8 max-w-md" />
      </header>

      <div className="mt-8 rounded-2xl border border-rose/40 bg-secondary/60 p-5 text-sm leading-relaxed">
        <strong className="font-medium text-rose">
          Reading these figures:{' '}
        </strong>
        Counts describe what companies reported to the California Safe
        Cosmetics Program. A reported ingredient is not proof that a product
        is unsafe — reports do not capture concentration, form, or exposure.
        Product counts are distinct products; one product may report several
        chemicals.
      </div>

      <div className="mt-8">
        <DashboardFilters
          years={options.years}
          categories={options.categories}
          brands={options.brands}
          companies={options.companies}
        />
      </div>

      <section aria-labelledby="kpi-heading" className="mt-10">
        <h2 id="kpi-heading" className="sr-only">
          Key metrics
        </h2>
        <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <KpiCard label="Products reported" value={fmt.format(t.products)} />
          <KpiCard label="Chemical records" value={fmt.format(t.records)} />
          <KpiCard label="Reporting companies" value={fmt.format(t.companies)} />
          <KpiCard label="Brands" value={fmt.format(t.brands)} />
          <KpiCard label="Distinct chemicals" value={fmt.format(t.chemicals)} />
          <KpiCard label="Primary categories" value={fmt.format(t.primaryCategories)} />
          <KpiCard label="Discontinued products" value={fmt.format(t.discontinuedProducts)} />
          <KpiCard
            label="Avg. chemicals / product"
            value={t.avgChemicalsPerProduct.toFixed(2)}
          />
        </dl>
      </section>

      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        <Panel
          title="Most Reported Chemicals"
          description="Number of distinct selected products reporting each chemical."
        >
          {s.topChemicals.length ? (
            <RankedBars items={s.topChemicals} unit="products" />
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No matching chemical records.
            </p>
          )}
        </Panel>

        <Panel
          title="Products by Category"
          description="Distinct selected products by primary category."
        >
          {s.categories.length ? (
            <CategoryBarChart data={s.categories} />
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No matching categories.
            </p>
          )}
        </Panel>

        <Panel
          title="Products by Year First Reported"
          description="Based on the initial report date of selected products."
          className="lg:col-span-2"
        >
          {s.productsByInitialReportYear.length ? (
            <YearTrendChart data={s.productsByInitialReportYear} />
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No reporting-year data available.
            </p>
          )}
        </Panel>

        <Panel
          title="Chemicals per Product"
          description="Number of distinct reportable chemicals listed by each selected product."
        >
          {s.chemicalsPerProduct.length ? (
            <DistributionChart data={s.chemicalsPerProduct} />
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No matching product data.
            </p>
          )}
        </Panel>

        <Panel
          title="Top Reporting Companies"
          description="Companies with the most distinct selected products."
        >
          {s.topCompanies.length ? (
            <RankedBars items={s.topCompanies} unit="products" />
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No matching companies.
            </p>
          )}
        </Panel>
      </div>

      <section aria-labelledby="obs-heading" className="mt-16">
        <PillHeading id="obs-heading">
          Descriptive Observations
        </PillHeading>
        <ul className="mx-auto mt-8 grid max-w-4xl gap-4 sm:grid-cols-2">
          {observations.map((observation) => (
            <li
              key={observation}
              className="rounded-3xl bg-secondary p-6 font-serif text-lg leading-snug italic"
            >
              {observation}
            </li>
          ))}
        </ul>
        <p className="mx-auto mt-6 max-w-3xl text-center text-xs leading-relaxed text-muted-foreground">
          Observations describe reporting frequency only. They are not safety
          classifications. Source: {s.generatedFrom},{' '}
          {siteConfig.dataset.publisher}.
        </p>
      </section>
    </div>
  )
}

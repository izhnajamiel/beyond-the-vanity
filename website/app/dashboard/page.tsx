import type { Metadata } from 'next'
import { CategoryBarChart, DistributionChart, YearTrendChart } from '@/components/dashboard/charts'
import { KpiCard, Panel, RankedBars } from '@/components/dashboard/panels'
import { PillHeading, PillLink, PinkDivider, ScriptTitle } from '@/components/site/ornaments'
import { getDashboardSummary } from '@/lib/data/repository'
import { siteConfig } from '@/lib/site-config'

export const metadata: Metadata = {
  title: 'Dashboard',
  description: 'Key reporting metrics from the California Safe Cosmetics Program dataset.',
}

const fmt = new Intl.NumberFormat('en-US')
const pct = (n: number, d: number) => `${((n / d) * 100).toFixed(1)}%`

export default async function DashboardPage() {
  const s = await getDashboardSummary()
  const t = s.totals
  const singleChem = s.chemicalsPerProduct.find((c) => c.name === '1')?.count ?? 0

  const observations = [
    `${s.topChemicals[0].name} is reported in ${pct(s.topChemicals[0].count, t.products)} of reported products, far more than any other chemical.`,
    `${s.categories[0].name} products make up ${pct(s.categories[0].count, t.products)} of all reported products.`,
    `${pct(singleChem, t.products)} of reported products list exactly one reportable chemical.`,
    `${pct(t.discontinuedProducts, t.products)} of reported products carry a discontinuation date.`,
  ]

  return (
    <div className="mx-auto max-w-6xl px-5 pt-14">
      <header className="text-center">
        <ScriptTitle className="text-6xl sm:text-7xl">Insights Dashboard</ScriptTitle>
        <p className="mx-auto mt-5 max-w-2xl text-pretty text-sm uppercase tracking-[0.25em] text-foreground/75">
          Chemical reporting patterns · CSCP {s.reportingWindow.start.slice(0, 4)}
          {'–'}
          {s.reportingWindow.end.slice(0, 4)}
        </p>
        <PinkDivider className="mx-auto mt-8 max-w-md" />
      </header>

      <div className="mt-8 rounded-2xl border border-rose/40 bg-secondary/60 p-5 text-sm leading-relaxed">
        <strong className="font-medium text-rose">Reading these figures: </strong>
        Counts describe what companies reported to the California Safe Cosmetics Program. A reported ingredient is not
        proof that a product is unsafe — reports do not capture concentration, form, or exposure. Product counts are
        distinct products (CDPH IDs); one product may report several chemicals.
      </div>

      <section aria-labelledby="kpi-heading" className="mt-12">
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
          <KpiCard label="Avg. chemicals / product" value={t.avgChemicalsPerProduct.toFixed(2)} />
        </dl>
      </section>

      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        <Panel
          title="Most Reported Chemicals"
          description="Number of distinct products reporting each chemical."
        >
          <RankedBars items={s.topChemicals} unit="products" />
        </Panel>
        <Panel title="Products by Category" description="Distinct reported products in the eight largest primary categories.">
          <CategoryBarChart data={s.categories} />
        </Panel>
        <Panel
          title="Products by Year First Reported"
          description="Based on each product's initial report date. 2020 reflects data through June only."
          className="lg:col-span-2"
        >
          <YearTrendChart data={s.productsByInitialReportYear} />
        </Panel>
        <Panel title="Chemicals per Product" description="How many reportable chemicals each product lists.">
          <DistributionChart data={s.chemicalsPerProduct} />
        </Panel>
        <Panel title="Top Reporting Companies" description="Companies with the most distinct reported products.">
          <RankedBars items={s.topCompanies} unit="products" />
        </Panel>
      </div>

      <section aria-labelledby="obs-heading" className="mt-16">
        <PillHeading id="obs-heading">Descriptive Observations</PillHeading>
        <ul className="mx-auto mt-8 grid max-w-4xl gap-4 sm:grid-cols-2">
          {observations.map((o) => (
            <li key={o} className="rounded-3xl bg-secondary p-6 font-serif text-lg leading-snug italic">
              {o}
            </li>
          ))}
        </ul>
        <p className="mx-auto mt-6 max-w-3xl text-center text-xs leading-relaxed text-muted-foreground">
          Observations are calculated directly from the dataset and describe reporting frequency only. They are not safety
          classifications. Source: {s.generatedFrom}, {siteConfig.dataset.publisher}.
        </p>
      </section>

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

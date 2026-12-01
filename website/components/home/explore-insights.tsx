import type { DashboardSummary } from '@/lib/data/cscp-summary'
import { PillHeading, PillLink } from '@/components/site/ornaments'

const fmt = new Intl.NumberFormat('en-US')

export function ExploreInsights({ summary }: { summary: DashboardSummary }) {
  const stats = [
    { value: fmt.format(summary.totals.products), label: 'Products reported' },
    { value: fmt.format(summary.totals.companies), label: 'Reporting companies' },
    { value: fmt.format(summary.totals.chemicals), label: 'Distinct chemicals' },
    { value: fmt.format(summary.totals.primaryCategories), label: 'Product categories' },
  ]

  return (
    <section aria-labelledby="insights-heading" className="mx-auto mt-24 max-w-6xl px-5">
      <PillHeading id="insights-heading">Explore Our Insights</PillHeading>
      <p className="mx-auto mt-6 max-w-2xl text-center text-pretty leading-relaxed text-muted-foreground">
        Our BI dashboard organizes the reporting data by chemical, category, company, and reporting year to help beauty
        brands understand where and how ingredients are being reported.
      </p>

      <dl className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col-reverse rounded-3xl border border-blush bg-card px-4 py-7 text-center">
            <dt className="mt-2 text-[11px] uppercase tracking-[0.25em] text-muted-foreground">{s.label}</dt>
            <dd className="font-serif text-4xl text-rose">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <PillLink href="/dashboard" variant="solid">
          Open the Dashboard
        </PillLink>
        <PillLink href="/data-management">Data Management</PillLink>
      </div>
    </section>
  )
}

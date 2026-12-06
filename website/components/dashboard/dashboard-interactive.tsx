'use client'

import { useState } from 'react'
import type { DashboardSummary, NamedCount } from '@/lib/data/cscp-summary'
import { CategoryBarChart, DistributionChart, YearTrendChart } from './charts'
import { KpiCard, Panel, RankedBars } from './panels'

type Selection = {
  type: string
  name: string
  count: number
}

const fmt = new Intl.NumberFormat('en-US')

export function DashboardInteractive({ summary }: { summary: DashboardSummary }) {
  const [selection, setSelection] = useState<Selection | null>(null)

  const selectItem = (type: string, item: NamedCount) => {
    setSelection({ type, name: item.name, count: item.count })
  }

  const selectYear = (item: { name: string; count: number }) => {
    setSelection({ type: 'Reporting year', ...item })
  }

  const selectKpi = (name: string, count: number) => {
    setSelection({ type: 'Metric', name, count })
  }

  const t = summary.totals

  return (
    <>
      <section aria-label="Interactive dashboard metrics" className="mt-12">
        <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <KpiCard
            label="Products reported"
            value={fmt.format(t.products)}
            onClick={() => selectKpi('Products reported', t.products)}
          />
          <KpiCard
            label="Chemical records"
            value={fmt.format(t.records)}
            onClick={() => selectKpi('Chemical records', t.records)}
          />
          <KpiCard
            label="Reporting companies"
            value={fmt.format(t.companies)}
            onClick={() => selectKpi('Reporting companies', t.companies)}
          />
          <KpiCard
            label="Brands"
            value={fmt.format(t.brands)}
            onClick={() => selectKpi('Brands', t.brands)}
          />
          <KpiCard
            label="Distinct chemicals"
            value={fmt.format(t.chemicals)}
            onClick={() => selectKpi('Distinct chemicals', t.chemicals)}
          />
          <KpiCard
            label="Primary categories"
            value={fmt.format(t.primaryCategories)}
            onClick={() => selectKpi('Primary categories', t.primaryCategories)}
          />
          <KpiCard
            label="Discontinued products"
            value={fmt.format(t.discontinuedProducts)}
            onClick={() => selectKpi('Discontinued products', t.discontinuedProducts)}
          />
          <KpiCard
            label="Avg. chemicals / product"
            value={t.avgChemicalsPerProduct.toFixed(2)}
            onClick={() => selectKpi('Average chemicals per product', t.avgChemicalsPerProduct)}
          />
        </dl>
      </section>

      {selection && (
        <section
          aria-live="polite"
          className="mt-6 rounded-2xl border border-rose/40 bg-secondary/60 p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-rose">
                Selected {selection.type}
              </p>
              <p className="mt-1 font-serif text-xl text-foreground">{selection.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Count: {fmt.format(selection.count)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelection(null)}
              className="rounded-full border border-rose/50 px-4 py-2 text-xs uppercase tracking-wider text-rose transition hover:bg-rose hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose"
            >
              Clear selection
            </button>
          </div>
        </section>
      )}

      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        <Panel
          title="Most Reported Chemicals"
          description="Number of distinct products reporting each chemical. Select an item to inspect it."
        >
          <RankedBars
            items={summary.topChemicals}
            unit="products"
            onSelect={(item) => selectItem('Chemical', item)}
          />
        </Panel>

        <Panel
          title="Products by Category"
          description="Distinct reported products in the largest primary categories. Select a bar to inspect it."
        >
          <CategoryBarChart
            data={summary.categories}
            onSelect={(item) => selectItem('Product category', item)}
          />
        </Panel>

        <Panel
          title="Products by Year First Reported"
          description="Based on each product's initial report date. 2020 reflects data through June only."
          className="lg:col-span-2"
        >
          <YearTrendChart
            data={summary.productsByInitialReportYear}
            onSelect={selectYear}
          />
        </Panel>

        <Panel
          title="Chemicals per Product"
          description="How many reportable chemicals each product lists. Select a bar to inspect it."
        >
          <DistributionChart
            data={summary.chemicalsPerProduct}
            onSelect={(item) => selectItem('Chemicals per product', item)}
          />
        </Panel>

        <Panel
          title="Top Reporting Companies"
          description="Companies with the most distinct reported products. Select an item to inspect it."
        >
          <RankedBars
            items={summary.topCompanies}
            unit="products"
            onSelect={(item) => selectItem('Reporting company', item)}
          />
        </Panel>
      </div>
    </>
  )
}
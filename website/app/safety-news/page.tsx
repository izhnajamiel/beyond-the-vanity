import type { Metadata } from 'next'
import { ExternalLink } from 'lucide-react'
import { PillHeading, PillLink, PinkDivider, ScriptTitle, Sparkle } from '@/components/site/ornaments'
import { getDashboardSummary } from '@/lib/data/repository'
import { verifiedNews } from '@/lib/data/safety-news'

export const metadata: Metadata = {
  title: 'Safety News',
  description: 'Cosmetic ingredient reporting, product safety, and regulatory updates with source links.',
}

const fmt = new Intl.NumberFormat('en-US')
const dateFmt = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

export default async function SafetyNewsPage() {
  const s = await getDashboardSummary()

  const datasetNotes = [
    {
      title: 'Titanium dioxide leads ingredient reports',
      body: `${fmt.format(s.topChemicals[0].count)} of ${fmt.format(s.totals.products)} reported products list titanium dioxide — consistent with its Proposition 65 listing in a specific respirable form.`,
    },
    {
      title: 'Makeup is the most reported category',
      body: `${fmt.format(s.categories[0].count)} reported products fall under non-permanent makeup, followed by nail and skin care products.`,
    },
    {
      title: 'Reformulation and discontinuation are tracked',
      body: `${fmt.format(s.totals.discontinuedProducts)} products carry a discontinuation date and ${fmt.format(s.totals.chemicalRemovedRecords)} chemical records note an ingredient removal date.`,
    },
  ]

  return (
    <div className="mx-auto max-w-5xl px-5 pt-14">
      <header className="text-center">
        <ScriptTitle className="text-6xl sm:text-7xl">Safety News</ScriptTitle>
        <p className="mx-auto mt-5 max-w-2xl text-pretty text-sm uppercase tracking-[0.25em] text-foreground/75">
          Ingredient reporting, product safety & regulatory updates
        </p>
        <PinkDivider className="mx-auto mt-8 max-w-md" />
      </header>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-rose/50 bg-card p-5">
          <p className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-rose">
            <span className="rounded-full bg-rose px-2.5 py-0.5 text-[10px] text-primary-foreground">Verified</span>
            External sources
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Summaries of official regulatory or agency information, each linked to its original source.
          </p>
        </div>
        <div className="rounded-2xl border border-dashed border-rose/50 bg-secondary/60 p-5">
          <p className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-rose">
            <span className="rounded-full border border-rose px-2.5 py-0.5 text-[10px]">Dataset</span>
            Project findings
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Descriptive counts from the CSCP dataset analyzed in this project. They are not safety classifications.
          </p>
        </div>
      </div>

      <section aria-labelledby="verified-heading" className="mt-16">
        <PillHeading id="verified-heading">Verified Updates</PillHeading>
        <ol className="mt-10 space-y-5">
          {verifiedNews.map((item) => (
            <li key={item.title}>
              <article className="rounded-[1.75rem] border border-blush bg-card p-6 sm:p-7">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] uppercase tracking-[0.22em]">
                  <span className="rounded-full bg-rose px-2.5 py-0.5 text-primary-foreground">Verified</span>
                  <time dateTime={item.date} className="text-rose">
                    {dateFmt.format(new Date(item.date))}
                  </time>
                  <span className="text-muted-foreground">{item.jurisdiction}</span>
                </div>
                <h3 className="mt-3 font-serif text-2xl leading-snug text-balance">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed">{item.summary}</p>
                <a
                  href={item.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm text-rose underline underline-offset-4"
                >
                  Source: {item.source.label}
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </article>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="dataset-heading" className="mt-20">
        <PillHeading id="dataset-heading">From Our Dataset</PillHeading>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {datasetNotes.map((n) => (
            <li key={n.title} className="rounded-[1.75rem] border border-dashed border-rose/50 bg-secondary p-6">
              <span className="rounded-full border border-rose px-2.5 py-0.5 text-[10px] uppercase tracking-[0.22em] text-rose">
                Dataset finding
              </span>
              <h3 className="mt-4 font-serif text-xl leading-snug">{n.title}</h3>
              <p className="mt-2 text-sm leading-relaxed">{n.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="reading-heading"
        className="mt-20 rounded-[2rem] bg-secondary p-8 sm:p-10"
      >
        <h2 id="reading-heading" className="flex items-center gap-3 font-script text-4xl text-rose">
          <Sparkle className="size-4" /> Reading reports responsibly
        </h2>
        <ul className="mt-5 space-y-3 text-sm leading-relaxed">
          <li>A reported ingredient is not automatically proof that a product is unsafe.</li>
          <li>Reports do not include ingredient concentration, form, or how a consumer is exposed.</li>
          <li>Some products may be missing because companies failed to report, so absence is not proof of safety.</li>
          <li>For health questions, consult official agency guidance or a qualified professional.</li>
        </ul>
        <div className="mt-7 flex flex-wrap gap-3">
          <PillLink href="/dashboard" variant="solid">
            View Dashboard
          </PillLink>
          <PillLink href="https://www.fda.gov/cosmetics" external>
            FDA Cosmetics
          </PillLink>
        </div>
      </section>
    </div>
  )
}

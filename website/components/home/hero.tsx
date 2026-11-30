import Image from 'next/image'
import { siteConfig } from '@/lib/site-config'
import type { DashboardSummary } from '@/lib/data/cscp-summary'
import { PillLink, PinkDivider, ScriptTitle, Sparkle } from '@/components/site/ornaments'

const fmt = new Intl.NumberFormat('en-US')

export function Hero({ summary }: { summary: DashboardSummary }) {
  return (
    <section aria-labelledby="hero-title" className="mx-auto max-w-6xl px-5 pt-14 sm:pt-20">
      <div className="relative text-center">
        <Sparkle className="absolute left-[8%] top-2 size-5 opacity-70" />
        <Sparkle className="absolute right-[12%] top-10 size-3 opacity-60" />
        <Sparkle className="absolute right-[6%] bottom-4 size-4 opacity-50" />
        <ScriptTitle className="text-6xl sm:text-8xl md:text-9xl">
          <span id="hero-title">{siteConfig.name}</span>
        </ScriptTitle>
        <p className="mx-auto mt-6 max-w-2xl text-pretty text-sm uppercase tracking-[0.3em] text-foreground/75 sm:text-base">
          {siteConfig.subtitle}
        </p>
        <PinkDivider className="mx-auto mt-8 max-w-md" />
      </div>

      <div className="mt-10 grid items-center gap-8 lg:grid-cols-[1fr_2.4fr_1fr]">
        <aside className="order-2 text-center lg:order-1 lg:text-left" aria-labelledby="dataset-side">
          <h2 id="dataset-side" className="text-xs uppercase tracking-[0.3em] text-rose">
            The Dataset
          </h2>
          <p className="mt-3 font-serif text-xl italic">{siteConfig.dataset.name}</p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {fmt.format(summary.totals.records)} reported chemical records across{' '}
            {fmt.format(summary.totals.products)} products, {summary.reportingWindow.start.slice(0, 4)}
            {'–'}
            {summary.reportingWindow.end.slice(0, 4)}.
          </p>
        </aside>

        <div className="order-1 overflow-hidden rounded-[2rem] border border-blush bg-secondary p-2 lg:order-2">
          <Image
            src="/images/hero-palettes.png"
            alt="Open eyeshadow palettes in blush, rose and champagne shades with brushes on ivory linen"
            width={1600}
            height={900}
            priority
            className="aspect-[16/9] w-full rounded-[1.6rem] object-cover"
          />
        </div>

        <aside className="order-3 text-center lg:text-right" aria-labelledby="authors-side">
          <h2 id="authors-side" className="text-xs uppercase tracking-[0.3em] text-rose">
            Prepared By
          </h2>
          <ul className="mt-3 space-y-1 font-serif text-xl italic">
            {siteConfig.authors.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Business Intelligence consulting project</p>
        </aside>
      </div>

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <PillLink href={siteConfig.dataset.portalUrl} external>
          Data Source
        </PillLink>
        <PillLink href="/dashboard" variant="solid">
          View Dashboard
        </PillLink>
      </div>
    </section>
  )
}

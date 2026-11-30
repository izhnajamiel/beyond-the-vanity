import Image from 'next/image'
import { siteConfig } from '@/lib/site-config'
import { PillHeading, Sparkle } from '@/components/site/ornaments'

const fields = [
  'Product label names & brand names',
  'Company / manufacturer names',
  'Primary and sub product categories',
  'CAS registry numbers & chemical names',
  'Number of reported chemicals per product',
  'Reporting, discontinuation & reformulation dates',
]

export function AboutDataset() {
  return (
    <section aria-labelledby="about-heading" className="mx-auto mt-24 max-w-6xl px-5">
      <PillHeading id="about-heading">About the Dataset</PillHeading>

      <div className="mt-10 grid gap-8 rounded-[2rem] bg-secondary p-6 sm:p-10 md:grid-cols-[1.5fr_1fr] md:items-center">
        <div>
          <p className="font-serif text-2xl leading-snug italic text-secondary-foreground sm:text-3xl">
            The California Safe Cosmetics Program collects information on hazardous and potentially hazardous ingredients
            in cosmetics sold in California.
          </p>
          <p className="mt-5 text-sm leading-relaxed sm:text-base">
            Under the California Safe Cosmetics Act, the manufacturer, packer, or distributor named on a product label
            must report any product containing ingredients known or suspected to cause cancer, birth defects, or other
            developmental or reproductive harm. Reporting applies to companies with at least $1 million in annual
            aggregate cosmetic sales that have sold products in California since January 1, 2007.
          </p>

          <h3 className="mt-7 text-xs uppercase tracking-[0.3em] text-rose">What each record contains</h3>
          <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            {fields.map((f) => (
              <li key={f} className="flex items-start gap-2">
                <Sparkle className="mt-1 size-2.5 shrink-0" />
                {f}
              </li>
            ))}
          </ul>

          <div className="mt-7 rounded-2xl border border-rose/40 bg-background/70 p-5">
            <h3 className="text-xs uppercase tracking-[0.3em] text-rose">An important note</h3>
            <p className="mt-2 text-sm leading-relaxed">
              A reported ingredient is <strong className="font-medium">not automatically proof</strong> that a product
              is unsafe. Reporting reflects the presence of a listed ingredient, not its concentration, form, or exposure
              route. The program also notes that some products may be missing because companies failed to report.
            </p>
          </div>

          <p className="mt-6 text-xs text-muted-foreground">
            Source:{' '}
            <a
              href={siteConfig.dataset.programUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-rose underline underline-offset-4"
            >
              California Safe Cosmetics Program
            </a>{' '}
            ·{' '}
            <a
              href={siteConfig.dataset.reportableListUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-rose underline underline-offset-4"
            >
              Reportable ingredient list
            </a>
          </p>
        </div>

        <div className="overflow-hidden rounded-[1.6rem] border border-blush">
          <Image
            src="/images/vanity-products.png"
            alt="Cosmetic bottles, a serum dropper, blush compact and nail polish on a pink marble tray"
            width={900}
            height={1200}
            className="aspect-[3/4] w-full object-cover"
          />
        </div>
      </div>
    </section>
  )
}

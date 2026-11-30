import Link from 'next/link'
import { siteConfig } from '@/lib/site-config'
import { PinkDivider } from './ornaments'

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-secondary/60">
      <div className="mx-auto max-w-6xl px-5 py-12">
        <PinkDivider className="mb-10" />
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <p className="font-script text-3xl text-rose">Beyond the Vanity</p>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
              A Business Intelligence consulting project exploring how chemical ingredients are reported across cosmetic
              products sold in California.
            </p>
          </div>
          <nav aria-label="Footer">
            <h2 className="text-xs uppercase tracking-[0.3em] text-rose">Explore</h2>
            <ul className="mt-4 space-y-2 text-sm">
              {siteConfig.nav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:text-rose">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <h2 className="text-xs uppercase tracking-[0.3em] text-rose">Source Attribution</h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Data: {siteConfig.dataset.publisher}.{' '}
              <a
                href={siteConfig.dataset.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-rose underline underline-offset-4"
              >
                CHHS Open Data Portal
              </a>
              .
            </p>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Reported ingredients are not, on their own, evidence that a product is unsafe. This site does not provide
              medical, legal, or safety advice.
            </p>
          </div>
        </div>
        <p className="mt-10 text-center text-xs tracking-[0.2em] text-muted-foreground uppercase">
          {'© 2026 Beyond the Vanity · BI Consulting Project'}
        </p>
      </div>
    </footer>
  )
}

'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { siteConfig } from '@/lib/site-config'
import { cn } from '@/lib/utils'
import { Sparkle } from './ornaments'

export function SiteHeader() {
  const pathname = usePathname()

  return (
    <header className="sticky top-0 z-40 bg-blush/95 backdrop-blur supports-[backdrop-filter]:bg-blush/85">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-3">
        <Link href="/" className="flex items-center gap-2 text-foreground" aria-label="Beyond the Vanity, home">
          <Image
            src="/logo.png"
            alt="Beyond the Vanity"
            width={45}
            height={45}
            priority
            className="rounded-full object-cover"
          />
          <span className="font-script text-2xl text-rose">Beyond the Vanity</span>
        </Link>
        <nav aria-label="Main">
          <ul className="flex items-center gap-1 sm:gap-2">
            {siteConfig.nav.map((item) => {
              const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] uppercase tracking-[0.22em] transition-colors sm:px-4 sm:text-xs',
                      active ? 'bg-background text-rose' : 'text-foreground/80 hover:bg-background/60 hover:text-rose',
                    )}
                  >
                    {active && <Sparkle className="size-2.5" />}
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
    </header>
  )
}
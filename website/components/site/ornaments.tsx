import Link from 'next/link'
import { cn } from '@/lib/utils'

export function Sparkle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('size-4 fill-current text-rose', className)}>
      <path d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0Z" />
    </svg>
  )
}

export function PinkDivider({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-3', className)} aria-hidden="true">
      <span className="h-px flex-1 bg-blush" />
      <Sparkle className="size-3" />
      <span className="h-px flex-1 bg-blush" />
    </div>
  )
}

export function PillHeading({
  children,
  as: Tag = 'h2',
  id,
  className,
}: {
  children: React.ReactNode
  as?: 'h1' | 'h2' | 'h3'
  id?: string
  className?: string
}) {
  return (
    <div className={cn('flex items-center justify-center gap-4', className)}>
      <span className="hidden h-px w-16 bg-blush sm:block" aria-hidden="true" />
      <Tag
        id={id}
        className="rounded-full border border-rose/60 px-7 py-2 text-center text-xs font-normal uppercase tracking-[0.3em] text-rose sm:text-sm"
      >
        {children}
      </Tag>
      <span className="hidden h-px w-16 bg-blush sm:block" aria-hidden="true" />
    </div>
  )
}

export function PillLink({
  href,
  children,
  variant = 'outline',
  external,
  className,
}: {
  href: string
  children: React.ReactNode
  variant?: 'outline' | 'solid'
  external?: boolean
  className?: string
}) {
  const classes = cn(
    'inline-flex items-center justify-center gap-2 rounded-full px-7 py-2.5 text-xs font-normal uppercase tracking-[0.25em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose',
    variant === 'outline'
      ? 'border border-rose/70 text-rose hover:bg-rose hover:text-primary-foreground'
      : 'bg-rose text-primary-foreground hover:bg-rose/85',
    className,
  )
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        {children}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    )
  }
  return (
    <Link href={href} className={classes}>
      {children}
    </Link>
  )
}

export function ScriptTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h1 className={cn('font-script text-balance leading-none text-rose', className)}>{children}</h1>
}

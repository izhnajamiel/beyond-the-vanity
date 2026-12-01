export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-14" role="status" aria-live="polite">
      <span className="sr-only">Loading data management records…</span>
      <div className="mx-auto h-16 w-72 animate-pulse rounded-full bg-secondary" />
      <div className="mx-auto mt-6 h-4 w-96 max-w-full animate-pulse rounded-full bg-secondary" />
      <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-3xl bg-secondary" />
        ))}
      </div>
      <div className="mt-12 h-96 animate-pulse rounded-[1.75rem] border border-blush bg-card" />
    </div>
  )
}

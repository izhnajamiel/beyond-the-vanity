'use client'

import { AlertCircle } from 'lucide-react'

export default function DataManagementError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-5 pt-24 text-center" role="alert">
      <AlertCircle className="mx-auto size-10 text-rose" aria-hidden="true" />
      <h1 className="mt-4 font-script text-5xl text-rose">Something went wrong</h1>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
        The data management records could not be loaded. No changes were made to any records.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-8 rounded-full border border-rose/70 px-7 py-2.5 text-xs uppercase tracking-[0.25em] text-rose transition-colors hover:bg-rose hover:text-primary-foreground"
      >
        Try again
      </button>
    </div>
  )
}

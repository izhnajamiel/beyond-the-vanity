import type { DataSource } from '@/lib/data/use-live-data'

const labels: Record<DataSource, string> = {
  loading: 'Showing the CSCP snapshot while checking the live database.',
  live: 'Showing figures from the live CSCP database.',
  snapshot: 'Live data is unavailable. Showing the CSCP snapshot.',
}

export function DashboardDataSource({ source, className }: { source: DataSource; className: string }) {
  return (
    <p role="status" data-data-source={source} className={className}>
      {labels[source]}
    </p>
  )
}

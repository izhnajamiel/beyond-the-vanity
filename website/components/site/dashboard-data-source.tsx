import type { DataSource } from '@/lib/data/use-live-data'

export function DashboardDataSource({ source, className }: { source: DataSource; className: string }) {
  return (
    <p role="status" data-data-source={source} className={className} hidden={source !== 'snapshot'}>
      {source === 'snapshot' && 'Showing the CSCP snapshot.'}
    </p>
  )
}

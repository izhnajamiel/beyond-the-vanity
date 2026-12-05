import type { Metadata } from 'next'
import { DashboardView } from '@/components/dashboard/dashboard-view'
import { getDashboardSummary } from '@/lib/data/repository'

export const metadata: Metadata = {
  title: 'Dashboard',
  description: 'Key reporting metrics from the California Safe Cosmetics Program dataset.',
}

export default async function DashboardPage() {
  return <DashboardView snapshot={await getDashboardSummary()} />
}

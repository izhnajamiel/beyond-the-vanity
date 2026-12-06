import type { Metadata } from 'next'
import { DashboardView } from '@/components/dashboard/dashboard-view'
import { getDashboardSummary } from '@/lib/data/repository'

export const metadata: Metadata = {
  title: 'Dashboard',
  description:
    'Explore reported cosmetic ingredients, product categories, and reporting trends.',
}

export default async function DashboardPage() {
  return <DashboardView snapshot={await getDashboardSummary()} />
}
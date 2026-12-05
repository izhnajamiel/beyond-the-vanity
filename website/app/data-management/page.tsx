import type { Metadata } from 'next'
import { ManagementView } from '@/components/data-management/management-view'
import { getManagementData } from '@/lib/data/management'

export const metadata: Metadata = {
  title: 'Data Management',
  description: 'Browse cosmetic products, companies, brands, and chemical reporting records.',
}

export default async function DataManagementPage() {
  return <ManagementView snapshot={await getManagementData()} />
}

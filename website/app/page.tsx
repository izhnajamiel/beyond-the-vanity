import { AboutDataset } from '@/components/home/about-dataset'
import { HomeData } from '@/components/home/home-data'
import { getDashboardSummary } from '@/lib/data/repository'

export default async function HomePage() {
  const summary = await getDashboardSummary()
  return (
    <HomeData snapshot={summary}>
      <AboutDataset />
    </HomeData>
  )
}

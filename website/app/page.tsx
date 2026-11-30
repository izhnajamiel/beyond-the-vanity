import { AboutDataset } from '@/components/home/about-dataset'
import { ExploreInsights } from '@/components/home/explore-insights'
import { Hero } from '@/components/home/hero'
import { getDashboardSummary } from '@/lib/data/repository'

export default async function HomePage() {
  const summary = await getDashboardSummary()
  return (
    <>
      <Hero summary={summary} />
      <AboutDataset />
      <ExploreInsights summary={summary} />
    </>
  )
}

'use client'

import type { ReactNode } from 'react'
import { DashboardDataSource } from '@/components/site/dashboard-data-source'
import type { DashboardSummary } from '@/lib/data/cscp-summary'
import { useLiveData } from '@/lib/data/use-live-data'
import { ExploreInsights } from './explore-insights'
import { Hero } from './hero'

export function HomeData({ snapshot, children }: { snapshot: DashboardSummary; children: ReactNode }) {
  const { data, source } = useLiveData('/api/vanity/dashboard', snapshot)

  return (
    <>
      <Hero summary={data} />
      <DashboardDataSource source={source} className="mx-auto mt-5 px-5 text-center text-xs text-muted-foreground" />
      {children}
      <ExploreInsights summary={data} />
    </>
  )
}

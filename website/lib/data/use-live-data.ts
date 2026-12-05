'use client'

import { useEffect, useState } from 'react'

export type DataSource = 'loading' | 'live' | 'snapshot'

export function useLiveData<T>(endpoint: string, snapshot: T) {
  const [data, setData] = useState(snapshot)
  const [source, setSource] = useState<DataSource>('loading')

  useEffect(() => {
    const request = new AbortController()
    let active = true
    const timeout = window.setTimeout(() => request.abort(), 8000)

    async function load() {
      try {
        const response = await fetch(endpoint, { cache: 'no-store', signal: request.signal })
        if (!response.ok) throw new Error(`Data request returned HTTP ${response.status}`)

        const result: T = await response.json()
        if (active) {
          setData(result)
          setSource('live')
        }
      } catch {
        if (active) setSource('snapshot')
      } finally {
        window.clearTimeout(timeout)
      }
    }

    void load()

    return () => {
      active = false
      window.clearTimeout(timeout)
      request.abort()
    }
  }, [endpoint])

  return { data, source }
}

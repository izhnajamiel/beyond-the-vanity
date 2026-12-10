
'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'

type FilterOption = {
  id: number
  name: string
}

type DashboardFiltersProps = {
  years: string[]
  categories: FilterOption[]
  brands: FilterOption[]
  companies: FilterOption[]
}

export function DashboardFilters({
  years,
  categories,
  brands,
  companies,
}: DashboardFiltersProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function updateFilter(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString())

    if (value) {
      params.set(key, value)
    } else {
      params.delete(key)
    }

    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    })
  }

  function resetFilters() {
    router.replace(pathname, { scroll: false })
  }

  const validBrands = brands.filter(
    (item) => !item.name.toLowerCase().includes('(do not use)'),
  )
  
  const hasFilters = ['year', 'category', 'brand', 'company'].some(
    (key) => searchParams.has(key),
  )

  return (
    <section className="rounded-3xl border border-blush bg-card p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl text-foreground">
            Explore the Data
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Filter dashboard insights by reporting year, category, brand, and company.
          </p>
        </div>

        <button
          type="button"
          onClick={resetFilters}
          disabled={!hasFilters}
          className="rounded-full border border-rose px-4 py-2 text-xs uppercase tracking-widest text-rose transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"
        >
          Reset Filters
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs uppercase tracking-wider text-muted-foreground">
          Reporting Year
          <select
            value={searchParams.get('year') ?? ''}
            onChange={(e) => updateFilter('year', e.target.value)}
            className="mt-2 w-full rounded-full border border-blush bg-background px-4 py-3 text-sm normal-case tracking-normal text-foreground outline-none focus:border-rose"
          >
            <option value="">All Years</option>
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs uppercase tracking-wider text-muted-foreground">
          Product Category
          <select
            value={searchParams.get('category') ?? ''}
            onChange={(e) => updateFilter('category', e.target.value)}
            className="mt-2 w-full rounded-full border border-blush bg-background px-4 py-3 text-sm normal-case tracking-normal text-foreground outline-none focus:border-rose"
          >
            <option value="">All Categories</option>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs uppercase tracking-wider text-muted-foreground">
          Brand
          <select
            value={searchParams.get('brand') ?? ''}
            onChange={(e) => updateFilter('brand', e.target.value)}
            className="mt-2 w-full rounded-full border border-blush bg-background px-4 py-3 text-sm normal-case tracking-normal text-foreground outline-none focus:border-rose"
          >
            <option value="">All Brands</option>
            {validBrands.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs uppercase tracking-wider text-muted-foreground">
          Company
          <select
            value={searchParams.get('company') ?? ''}
            onChange={(e) => updateFilter('company', e.target.value)}
            className="mt-2 w-full rounded-full border border-blush bg-background px-4 py-3 text-sm normal-case tracking-normal text-foreground outline-none focus:border-rose"
          >
            <option value="">All Companies</option>
            {companies.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  )
}

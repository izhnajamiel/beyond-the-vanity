'use client'

import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { NamedCount } from '@/lib/data/cscp-summary'

const fmt = new Intl.NumberFormat('en-US')
const axis = { fontSize: 11, fill: 'var(--muted-foreground)' }
const tooltipStyle = {
  background: 'var(--card)',
  border: '1px solid var(--border)',
  borderRadius: 12,
  fontSize: 12,
  color: 'var(--foreground)',
}

export function YearTrendChart({ data }: { data: { year: string; count: number }[] }) {
  return (
    <div className="h-72 w-full" role="img" aria-label="Area chart of products by year first reported, 2009 to 2020">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="roseFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.45} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} />
          <XAxis dataKey="year" tick={axis} tickLine={false} axisLine={false} />
          <YAxis tick={axis} tickLine={false} axisLine={false} width={48} tickFormatter={(v) => fmt.format(v)} />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(v) => [fmt.format(Number(v)), 'Products']}
            labelFormatter={(l) => `First reported ${l}`}
          />
          <Area type="monotone" dataKey="count" stroke="var(--chart-1)" strokeWidth={2} fill="url(#roseFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function CategoryBarChart({ data }: { data: NamedCount[] }) {
  return (
    <div className="h-80 w-full" role="img" aria-label="Bar chart of reported products by primary category">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" horizontal={false} />
          <XAxis type="number" tick={axis} tickLine={false} axisLine={false} tickFormatter={(v) => fmt.format(v)} />
          <YAxis type="category" dataKey="name" tick={axis} tickLine={false} axisLine={false} width={150} />
          <Tooltip
            cursor={{ fill: 'var(--secondary)' }}
            contentStyle={tooltipStyle}
            formatter={(v) => [fmt.format(Number(v)), 'Products']}
          />
          <Bar dataKey="count" fill="var(--chart-2)" radius={[0, 8, 8, 0]} barSize={16} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function DistributionChart({ data }: { data: NamedCount[] }) {
  return (
    <div className="h-64 w-full" role="img" aria-label="Bar chart of number of reported chemicals per product">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} />
          <XAxis dataKey="name" tick={axis} tickLine={false} axisLine={false} />
          <YAxis tick={axis} tickLine={false} axisLine={false} width={48} tickFormatter={(v) => fmt.format(v)} />
          <Tooltip
            cursor={{ fill: 'var(--secondary)' }}
            contentStyle={tooltipStyle}
            formatter={(v) => [fmt.format(Number(v)), 'Products']}
            labelFormatter={(l) => `${l} reported chemical(s)`}
          />
          <Bar dataKey="count" fill="var(--chart-1)" radius={[8, 8, 0, 0]} barSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

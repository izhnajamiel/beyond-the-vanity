'use client'

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { NamedCount } from '@/lib/data/cscp-summary'

type Selection = { name: string; count: number }
type SelectHandler = (item: Selection) => void

const fmt = new Intl.NumberFormat('en-US')
const axis = { fontSize: 11, fill: 'var(--muted-foreground)' }

const tooltipStyle = {
  background: 'var(--card)',
  border: '1px solid var(--border)',
  borderRadius: 12,
  fontSize: 12,
  color: 'var(--foreground)',
}

export function YearTrendChart({
  data,
  onSelect,
}: {
  data: { year: string; count: number }[]
  onSelect?: SelectHandler
}) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
          onClick={(state: any) => {
            const item = state?.activePayload?.[0]?.payload
            if (item && onSelect) onSelect({ name: item.year, count: item.count })
          }}
        >
          <defs>
            <linearGradient id="roseFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.45} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} />
          <XAxis dataKey="year" tick={axis} tickLine={false} axisLine={false} />
          <YAxis
            tick={axis}
            tickLine={false}
            axisLine={false}
            width={48}
            tickFormatter={(v) => fmt.format(v)}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(v) => [fmt.format(Number(v)), 'Products']}
            labelFormatter={(l) => `First reported ${l}`}
          />
          <Area
            type="monotone"
            dataKey="count"
            stroke="var(--chart-1)"
            strokeWidth={2}
            fill="url(#roseFill)"
            activeDot={{ r: 6, cursor: 'pointer' }}
          />
        </AreaChart>
      </ResponsiveContainer>
      {onSelect && (
        <p className="mt-2 text-center text-xs text-muted-foreground">
          Select a point on the chart to inspect a reporting year.
        </p>
      )}
    </div>
  )
}

export function CategoryBarChart({
  data,
  onSelect,
}: {
  data: NamedCount[]
  onSelect?: SelectHandler
}) {
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
          onClick={(state: any) => {
            const item = state?.activePayload?.[0]?.payload
            if (item && onSelect) onSelect({ name: item.name, count: item.count })
          }}
        >
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" horizontal={false} />
          <XAxis
            type="number"
            tick={axis}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => fmt.format(v)}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={axis}
            tickLine={false}
            axisLine={false}
            width={150}
          />
          <Tooltip
            cursor={{ fill: 'var(--secondary)' }}
            contentStyle={tooltipStyle}
            formatter={(v) => [fmt.format(Number(v)), 'Products']}
          />
          <Bar
            dataKey="count"
            fill="var(--chart-2)"
            radius={[0, 8, 8, 0]}
            barSize={16}
            cursor={onSelect ? 'pointer' : 'default'}
            activeBar={{ stroke: 'var(--foreground)', strokeWidth: 1 }}
          />
        </BarChart>
      </ResponsiveContainer>
      {onSelect && (
        <p className="mt-2 text-center text-xs text-muted-foreground">
          Select a bar to inspect a product category.
        </p>
      )}
    </div>
  )
}

export function DistributionChart({
  data,
  onSelect,
}: {
  data: NamedCount[]
  onSelect?: SelectHandler
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
          onClick={(state: any) => {
            const item = state?.activePayload?.[0]?.payload
            if (item && onSelect) onSelect({ name: item.name, count: item.count })
          }}
        >
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} />
          <XAxis dataKey="name" tick={axis} tickLine={false} axisLine={false} />
          <YAxis
            tick={axis}
            tickLine={false}
            axisLine={false}
            width={48}
            tickFormatter={(v) => fmt.format(v)}
          />
          <Tooltip
            cursor={{ fill: 'var(--secondary)' }}
            contentStyle={tooltipStyle}
            formatter={(v) => [fmt.format(Number(v)), 'Products']}
            labelFormatter={(l) => `${l} reported chemical(s)`}
          />
          <Bar
            dataKey="count"
            fill="var(--chart-1)"
            radius={[8, 8, 0, 0]}
            barSize={36}
            cursor={onSelect ? 'pointer' : 'default'}
            activeBar={{ stroke: 'var(--foreground)', strokeWidth: 1 }}
          />
        </BarChart>
      </ResponsiveContainer>
      {onSelect && (
        <p className="mt-2 text-center text-xs text-muted-foreground">
          Select a bar to inspect the number of chemicals reported per product.
        </p>
      )}
    </div>
  )
}
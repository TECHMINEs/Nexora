'use client';

import type { JSX } from 'react';
import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { formatINR, coverageClassLabel } from '@/lib/format';
import type { GapBarsProps } from '@/lib/types';

export function GapBars({ gap }: GapBarsProps): JSX.Element {
  const chartData = gap.rows.map((r) => ({
    name: coverageClassLabel(r.coverageClass),
    usable: r.usableProtection.value,
    gap: r.gap.value,
  }));

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-neutral-300" aria-label="Insurance chart legend">
        <span><span className="text-gap-protected">■</span> Usable protection</span>
        <span><span className="text-brand-500">■</span> Potential gap</span>
        <span>Amounts in ₹ crore</span>
      </div>
      <div className="w-full overflow-x-auto" role="region" aria-label="Insurance gap chart, scroll horizontally on small screens">
      <div className="h-72 min-w-[540px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 10, right: 22, left: 8, bottom: 12 }}
        >
          <XAxis
            type="number"
            tickFormatter={(v) => formatINR(v, { unit: 'cr', digits: 1 })}
            tick={{ fontSize: 10, fill: 'rgb(var(--k-dim))' }}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fontSize: 11, fill: 'rgb(var(--k-fg))' }}
            width={150}
          />
          <Tooltip
            formatter={(val: unknown) => [
              formatINR(typeof val === 'number' ? val : Number(val) || 0),
            ]}
          />
          <Bar
            dataKey="usable"
            name="Policy would pay"
            fill="rgb(var(--k-cover))"
            stackId="stack"
          />
          <Bar
            dataKey="gap"
            name="Not insured"
            fill="rgb(var(--k-red))"
            stroke="rgb(var(--k-dim))"
            strokeWidth={1}
            stackId="stack"
          />
        </BarChart>
      </ResponsiveContainer>
      </div>
      </div>
    </div>
  );
}

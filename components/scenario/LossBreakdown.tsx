'use client';

import type { JSX } from 'react';
import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TrackedCell } from '@/components/common/TrackedCell';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { formatINR } from '@/lib/format';
import type { LossBreakdownProps } from '@/lib/types';

export function LossBreakdown({ view, facilityId }: LossBreakdownProps): JSX.Element {
  const { gross, residual, committed } = view;

  const chartData = [
    {
      name: 'No controls',
      physical: gross.components.physical.value,
      inventory: gross.components.inventory.value,
      bi: gross.components.bi.value,
      extra: gross.components.extraExpense.value + gross.components.recovery.value,
      supply: gross.components.supplyChain.value,
    },
    {
      name: 'Verified',
      physical: residual.components.physical.value,
      inventory: residual.components.inventory.value,
      bi: residual.components.bi.value,
      extra: residual.components.extraExpense.value + residual.components.recovery.value,
      supply: residual.components.supplyChain.value,
    },
    {
      name: 'Planned',
      physical: committed.components.physical.value,
      inventory: committed.components.inventory.value,
      bi: committed.components.bi.value,
      extra: committed.components.extraExpense.value + committed.components.recovery.value,
      supply: committed.components.supplyChain.value,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Chart */}
      <div className="w-full overflow-x-auto" role="region" aria-label="Loss comparison chart, scroll horizontally on small screens">
      <div className="h-72 min-w-[620px] pt-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 20, left: 24, bottom: 28 }}>
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'rgb(var(--k-fg))' }} height={48} interval={0} />
            <YAxis
              tickFormatter={(v) => formatINR(v, { unit: 'cr', digits: 1 })}
              tick={{ fontSize: 11, fill: 'rgb(var(--k-dim))' }}
            />
            <Tooltip
              formatter={(val: unknown) => [
                formatINR(typeof val === 'number' ? val : Number(val) || 0),
              ]}
            />
            <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
            <Bar dataKey="physical" name="Physical Damage" fill="rgb(var(--k-red))" stackId="a" />
            <Bar dataKey="inventory" name="Inventory Loss" fill="rgb(var(--k-fg))" stackId="a" />
            <Bar dataKey="bi" name="Business Interruption" fill="rgb(var(--k-dim))" stackId="a" />
            <Bar dataKey="extra" name="Extra Expense & Cleanup" fill="rgb(var(--k-grey))" stackId="a" />
            <Bar dataKey="supply" name="Supply-Chain Loss" fill="rgb(var(--k-b300))" stackId="a" />
          </BarChart>
        </ResponsiveContainer>
      </div>
      </div>

      {/* Table Comparison */}
      <div className="border border-line rounded-md overflow-x-auto bg-card text-xs" role="region" aria-label="Detailed loss comparison, scroll horizontally on small screens">
        <Table className="min-w-[760px]">
          <TableHeader className="bg-canvas">
            <TableRow>
              <TableHead className="text-xs">Component</TableHead>
              <TableHead className="text-xs">Gross Exposure</TableHead>
              <TableHead className="text-xs">With today’s fixes</TableHead>
              <TableHead className="text-xs">With agreed fixes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="font-medium text-ink">Physical Damage</TableCell>
              <TableCell><TrackedCell tracked={gross.components.physical} kind="inr" facilityId={facilityId} /></TableCell>
              <TableCell><TrackedCell tracked={residual.components.physical} kind="inr" facilityId={facilityId} /></TableCell>
              <TableCell><TrackedCell tracked={committed.components.physical} kind="inr" facilityId={facilityId} /></TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium text-ink">Inventory Loss</TableCell>
              <TableCell><TrackedCell tracked={gross.components.inventory} kind="inr" facilityId={facilityId} /></TableCell>
              <TableCell><TrackedCell tracked={residual.components.inventory} kind="inr" facilityId={facilityId} /></TableCell>
              <TableCell><TrackedCell tracked={committed.components.inventory} kind="inr" facilityId={facilityId} /></TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium text-ink">Business Interruption</TableCell>
              <TableCell><TrackedCell tracked={gross.components.bi} kind="inr" facilityId={facilityId} /></TableCell>
              <TableCell><TrackedCell tracked={residual.components.bi} kind="inr" facilityId={facilityId} /></TableCell>
              <TableCell><TrackedCell tracked={committed.components.bi} kind="inr" facilityId={facilityId} /></TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium text-ink">Extra Expense</TableCell>
              <TableCell><TrackedCell tracked={gross.components.extraExpense} kind="inr" facilityId={facilityId} /></TableCell>
              <TableCell><TrackedCell tracked={residual.components.extraExpense} kind="inr" facilityId={facilityId} /></TableCell>
              <TableCell><TrackedCell tracked={committed.components.extraExpense} kind="inr" facilityId={facilityId} /></TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium text-ink">Cleanup / Recovery</TableCell>
              <TableCell><TrackedCell tracked={gross.components.recovery} kind="inr" facilityId={facilityId} /></TableCell>
              <TableCell><TrackedCell tracked={residual.components.recovery} kind="inr" facilityId={facilityId} /></TableCell>
              <TableCell><TrackedCell tracked={committed.components.recovery} kind="inr" facilityId={facilityId} /></TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium text-ink">Supply-Chain Loss</TableCell>
              <TableCell><TrackedCell tracked={gross.components.supplyChain} kind="inr" facilityId={facilityId} /></TableCell>
              <TableCell><TrackedCell tracked={residual.components.supplyChain} kind="inr" facilityId={facilityId} /></TableCell>
              <TableCell><TrackedCell tracked={committed.components.supplyChain} kind="inr" facilityId={facilityId} /></TableCell>
            </TableRow>
            <TableRow className="bg-canvas font-bold border-t-2">
              <TableCell className="text-ink">Total Loss</TableCell>
              <TableCell><TrackedCell tracked={gross.total} kind="inr" facilityId={facilityId} /></TableCell>
              <TableCell><TrackedCell tracked={residual.total} kind="inr" facilityId={facilityId} /></TableCell>
              <TableCell><TrackedCell tracked={committed.total} kind="inr" facilityId={facilityId} /></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

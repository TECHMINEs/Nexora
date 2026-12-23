'use client';

import type { JSX } from 'react';
import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { LedgerTableProps, LedgerState } from '@/lib/types';

export function LedgerTable({
  entries,
  selectedId,
  onSelect,
  kindFilter,
}: LedgerTableProps): JSX.Element {
  const filtered = entries.filter((e) => {
    if (kindFilter === 'all') return true;
    return e.kind === kindFilter;
  });

  const stateColors: Record<LedgerState, string> = {
    recommended: 'bg-canvas text-neutral-200 border-line',
    accepted: 'bg-panel-2 text-white border-stroke',
    in_procurement: 'bg-panel-2 text-white border-stroke',
    implemented: 'bg-panel-2 text-white border-stroke',
    verified: 'bg-green-950/40 text-green-400 border-green-500/40',
    drift_detected: 'bg-red-950/40 text-red-400 border-red-500/40',
    retired: 'bg-canvas text-neutral-400 border-line line-through',
  };

  return (
    <div className="border border-line rounded-md overflow-hidden bg-card text-xs">
      <Table className="min-w-[900px]">
        <TableHeader className="bg-canvas">
          <TableRow>
            <TableHead className="text-xs">ID</TableHead>
            <TableHead className="text-xs">Kind</TableHead>
            <TableHead className="text-xs">Title</TableHead>
            <TableHead className="text-xs">Target</TableHead>
            <TableHead className="text-xs">Current State</TableHead>
            <TableHead className="text-xs">Owner</TableHead>
            <TableHead className="text-xs">Due Date</TableHead>
            <TableHead className="text-xs text-center">Evidence Count</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((e) => {
            const isSelected = selectedId === e.id;
            return (
              <TableRow
                key={e.id}
                onClick={() => onSelect(e.id)}
                className={cn(
                  'cursor-pointer transition-colors',
                  isSelected ? 'bg-brand-50/80 font-medium' : 'hover:bg-muted/40'
                )}
              >
                <TableCell className="font-mono text-xs font-semibold text-brand-900">
                  {e.id}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="text-xs uppercase font-mono">
                    {e.kind}
                  </Badge>
                </TableCell>
                <TableCell className="font-semibold text-ink">{e.title}</TableCell>
                <TableCell className="capitalize text-muted-foreground">{e.target.replace('_', ' ')}</TableCell>
                <TableCell>
                  <span
                    className={cn(
                      'inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border capitalize',
                      stateColors[e.state]
                    )}
                  >
                    {e.state.replace('_', ' ')}
                  </span>
                </TableCell>
                <TableCell className="text-muted-foreground">{e.owner}</TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {e.dueDate}
                </TableCell>
                <TableCell className="text-center font-mono font-medium">
                  {e.evidence.length}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

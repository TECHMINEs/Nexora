'use client';

import type { JSX } from 'react';
import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import type { ThresholdTableProps, SignalReading } from '@/lib/types';

const signalNames: Record<string, string> = {
  rain24hMm: '24-hour rainfall',
  windKmh: 'Wind speed',
  tankTempC: 'Tank temperature',
  vapourPpm: 'Vapour concentration',
};

export function ThresholdTable({
  thresholds,
  latest,
}: ThresholdTableProps): JSX.Element {
  const latestMap = new Map<string, SignalReading>();
  if (latest) {
    latest.forEach((s) => latestMap.set(s.signal, s));
  }

  return (
    <div className="border border-line rounded-md overflow-hidden bg-card text-xs">
      <Table className="min-w-[820px]">
        <TableHeader className="bg-canvas">
          <TableRow>
            <TableHead className="text-xs">Reading</TableHead>
            <TableHead className="text-xs">Source Unit</TableHead>
            <TableHead className="text-xs">Watch Threshold</TableHead>
            <TableHead className="text-xs">Alert Threshold</TableHead>
            <TableHead className="text-xs">Incident Threshold</TableHead>
            <TableHead className="text-xs text-right">Latest Reading</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {thresholds.map((th) => {
            const reading = latestMap.get(th.signal);
            const isAlert = reading && reading.value >= th.alertAt;
            const isIncident = th.incidentAt && reading && reading.value >= th.incidentAt;

            return (
              <TableRow key={th.signal}>
                <TableCell className="font-semibold text-ink">
                  {signalNames[th.signal] ?? th.signal}
                </TableCell>
                <TableCell className="text-muted-foreground">{th.unit}</TableCell>
                <TableCell className="font-mono text-white bg-panel-2/40">
                  &ge; {th.watchAt} {th.unit}
                </TableCell>
                <TableCell className="font-mono text-white bg-panel-2/40">
                  &ge; {th.alertAt} {th.unit}
                </TableCell>
                <TableCell className="font-mono text-red-400 bg-red-950/40/40">
                  {th.incidentAt !== null ? `≥ ${th.incidentAt} ${th.unit}` : 'Site Intersection'}
                </TableCell>
                <TableCell className="text-right font-mono font-bold">
                  {reading ? (
                    <Badge
                      variant="outline"
                      className={
                        isIncident
                          ? 'border-red-400 bg-red-950/40 text-red-400 font-bold'
                          : isAlert
                          ? 'border-stroke bg-panel-2 text-white font-bold'
                          : 'border-line text-ink'
                      }
                    >
                      {reading.value} {reading.unit}
                    </Badge>
                  ) : (
                    <span className="text-muted-foreground text-xs font-normal italic">
                      No reading yet
                    </span>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

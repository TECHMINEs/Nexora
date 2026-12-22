'use client';

import React from 'react';
import Link from 'next/link';
import { useFacilityModel } from '@/lib/store';
import { SectionCard } from '@/components/common/SectionCard';
import { ThresholdTable } from '@/components/monitoring/ThresholdTable';
import { AdvisoryList } from '@/components/monitoring/AdvisoryList';
import { AlertQualityChecks } from '@/components/monitoring/AlertQualityChecks';
import { Disclaimer } from '@/components/common/Disclaimer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { alertQualityChecks } from '@/lib/engines/monitoring';
import type { FacilityId } from '@/lib/types';
import { PlayCircle } from 'lucide-react';

export default function MonitoringPage({
  params,
}: {
  params: { id: string };
}): JSX.Element {
  const facilityId = params.id as FacilityId;
  const model = useFacilityModel(facilityId);
  const { thresholds, advisories, replayStatus, replayCase, ledger } = model;

  const latestSignals = replayStatus.latestStep ? replayStatus.latestStep.signals : null;

  const qualityChecks = alertQualityChecks(replayStatus.log);

  // Advisory IDs fired anywhere in the replay so far.
  const firedIds = replayStatus.log.flatMap((l) => l.advisoryIds);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold font-display text-ink">Warning signs</h1>

          </div>
          <p className="text-xs text-muted-foreground">
            Which readings should worry this factory, and what to do as a disaster gets closer.
          </p>
        </div>
        <Button asChild size="sm" className="bg-brand-500 hover:bg-brand-500 text-black font-display font-bold uppercase tracking-wider text-xs h-8">
          <Link href="/replay" className="flex items-center gap-1.5">
            <PlayCircle className="w-4 h-4" />
            <span>Replay a disaster</span>
          </Link>
        </Button>
      </div>

      {/* Mandatory Official Notice */}
      <Disclaimer variant="official_source" />

      {/* Replay State Chip Header */}
      <div className="p-3 bg-card border border-line rounded-lg shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-muted-foreground uppercase text-xs tracking-wider">
            Replay status:
          </span>
          <Badge className="bg-brand-500 text-black font-mono text-xs">
            {replayStatus.state}
          </Badge>
          <span className="text-muted-foreground">
            &bull; Active Case: <span className="font-bold text-ink">{replayCase.title}</span>
          </span>
        </div>
        <div className="text-xs font-mono text-muted-foreground">
          {replayStatus.active ? 'Armed & Synchronised' : 'Idle (Run Replay to advance)'}
        </div>
      </div>

      {/* Threshold Configuration vs Latest Telemetry */}
      <SectionCard
        title="Warning levels"

        description="The readings that move this factory to watch, alert or incident. They fill in as you step through the replay."
      >
        <ThresholdTable thresholds={thresholds} latest={latestSignals} />
      </SectionCard>

      {/* Windowed Advisories */}
      <SectionCard
        title="What to do, and when"

        description="From a week before to the days after."
      >
        <AdvisoryList
          advisories={advisories}
          firedIds={firedIds}
          ledger={ledger}
        />
      </SectionCard>

      {/* Quality Checks */}
      <SectionCard
        title="Are these alerts any good?"

        description="Checks that each alert is relevant, useful and not repeated."
      >
        <AlertQualityChecks checks={qualityChecks} />
      </SectionCard>
    </div>
  );
}

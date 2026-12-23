'use client';

import type { JSX } from 'react';
import React from 'react';
import { useDemoStore, useFacilityModel } from '@/lib/store';
import { SectionCard } from '@/components/common/SectionCard';
import { CaseToggle } from '@/components/replay/CaseToggle';
import { ReplayTimeline } from '@/components/replay/ReplayTimeline';
import { SignalChart } from '@/components/replay/SignalChart';
import { OutcomePanel } from '@/components/replay/OutcomePanel';
import { AdvisoryList } from '@/components/monitoring/AdvisoryList';
import { Disclaimer } from '@/components/common/Disclaimer';
import { getReplayCase } from '@/data';
import type { EventState } from '@/lib/types';

export default function ReplayConsolePage(): JSX.Element {
  const { state, selectReplayCase, stepReplay, resetReplay } = useDemoStore();
  const replayState = state.replay;
  const currentCase = getReplayCase(replayState.caseId);

  const model = useFacilityModel(currentCase.facilityId);
  const { thresholds, advisories, ledger, outcome } = model;

  const visitedStates: EventState[] = ['NORMAL'];
  replayState.log.forEach((l) => {
    if (!visitedStates.includes(l.to)) visitedStates.push(l.to);
  });

  const firedIds = replayState.log.flatMap((l) => l.advisoryIds);
  const isPostMortemReached = replayState.eventState === 'POST_MORTEM';
  const eventTime = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  }).format(new Date(currentCase.t0));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-3xl font-bold font-display text-ink">Replay a real disaster</h1>

          </div>
          <p className="max-w-2xl text-base text-body">
            Two real events, with made-up readings for a made-up site. Step forward and see what it should be doing at each point.
          </p>
        </div>
      </div>

      {/* Case Toggle Switcher */}
      <CaseToggle value={replayState.caseId} onChange={selectReplayCase} />

      {/* Mandatory Official Notice */}
      <div className="max-w-4xl"><Disclaimer variant="official_source" /></div>

      {/* Case Evidence Summary Header */}
      <div className="p-4 sm:p-5 bg-card border border-line shadow-sm space-y-3 text-sm">
        <div className="flex flex-col gap-1 border-b border-line/60 pb-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <span className="font-bold text-ink">{currentCase.title}</span>
          <span className="shrink-0 text-xs text-muted-foreground">
            Reference time: {eventTime} IST
          </span>
        </div>
        <p className="text-brand-900 bg-brand-50 p-3 border border-brand-200 leading-relaxed" title={currentCase.evidenceSummary}>
          <span className="font-semibold">Recorded context: </span>
          {currentCase.evidenceSummary.replace(/\s*\([^)]*§[^)]*\)/g, '')}
        </p>
      </div>

      {/* Replay Stepper Timeline */}
      <ReplayTimeline
        replayCase={currentCase}
        stepIndex={replayState.stepIndex}
        log={replayState.log}
        onStep={stepReplay}
        onReset={resetReplay}
      />

      {/* Triggered Advisories & Actions */}
      <SectionCard
        title="What to do now"

        description="New instructions appear as the event gets closer."
      >
        <AdvisoryList
          advisories={advisories}
          firedIds={firedIds}
          ledger={ledger}
          onlyFired
        />
      </SectionCard>

      {/* Telemetry Signals Chart */}
      <SectionCard
        title="Readings against warning levels"

        description="Rain, wind or gas readings during the event. Signal values are illustrative, not historical readings."
      >
        <SignalChart
          replayCase={currentCase}
          thresholds={thresholds}
          stepIndex={replayState.stepIndex}
        />
      </SectionCard>

      {/* Outcome Recalibration Panel */}
      <OutcomePanel
        outcome={outcome}
        replayCase={currentCase}
        reached={isPostMortemReached}
      />

    </div>
  );
}

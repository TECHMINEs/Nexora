'use client';

import type { JSX } from 'react';
import React from 'react';
import { useFacilityModel } from '@/lib/store';
import { SectionCard } from '@/components/common/SectionCard';
import { PriorityQueue } from '@/components/mitigation/PriorityQueue';
import { EmptyState } from '@/components/common/EmptyState';
import type { FacilityId } from '@/lib/types';
import Link from 'next/link';
import { formatINR, formatScore100 } from '@/lib/format';

export default function MitigationPlanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): JSX.Element {
  const facilityId = React.use(params).id as FacilityId;
  const model = useFacilityModel(facilityId);
  const { priorities, ledger } = model;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold font-display text-ink">Fixes, in order</h1>

          </div>
          <p className="text-sm text-muted-foreground">Which fixes could cut the loss most, and what proof each still needs.</p>
        </div>
      </div>

      <section className="grid gap-3 md:grid-cols-3">
        {priorities.slice(0, 3).map((item) => (
          <article key={item.entryId} className="flex min-w-0 flex-col border border-line bg-card p-5">
            <p className="font-mono text-xs font-bold uppercase text-brand-400">Priority {item.rank}</p>
            <h2 className="mt-2 font-display text-lg font-bold text-ink">{item.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">Priority score: <strong className="text-ink">{formatScore100(item.score.value, 0)} / 100</strong></p>
            <p className="mt-1 text-sm text-muted-foreground">Potential avoided loss: <strong className="text-ink">{item.avoidedLoss.value > 0 ? formatINR(item.avoidedLoss.value) : 'not estimated'}</strong></p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Counts only once the fix is finished and proven.</p>
            <Link href={`/facility/${facilityId}/ledger?entry=${item.entryId}`} className="mt-auto pt-4 text-sm font-semibold text-brand-400 underline underline-offset-4">Review action evidence →</Link>
          </article>
        ))}
      </section>
      <details className="border border-line bg-card p-4 sm:p-5">
        <summary className="cursor-pointer font-display text-base font-bold text-ink">Explore the full action ranking and scoring</summary>
        <div className="mt-5 space-y-5">
      {/* Formula Strip Card */}
      <div className="p-3 bg-card border border-line rounded-lg shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-muted-foreground uppercase text-xs tracking-wider">
            How the order is set:
          </span>
          <span className="font-mono text-ink font-semibold">
            Priority = (Impact &times; Likelihood &times; Urgency &times; Feasibility) &divide; 625
          </span>
        </div>
        <span className="text-xs text-muted-foreground">
          Out of 100. A score of 40 or more is urgent.
        </span>
      </div>

      {/* Main Priority Queue Table */}
      <SectionCard
        title="Every open fix, ranked"

        description="Fixes still waiting for money, work or proof."
      >
        {priorities.length > 0 ? (
          <PriorityQueue items={priorities} ledger={ledger} facilityId={facilityId} />
        ) : (
          <EmptyState
            title="Every fix is finished"
            reason="Nothing is waiting on this list."
            nextStep="Check proof of work for anything that has lapsed"
          />
        )}
      </SectionCard>
        </div>
      </details>
    </div>
  );
}

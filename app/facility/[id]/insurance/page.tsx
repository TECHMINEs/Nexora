'use client';

import type { JSX } from 'react';
import React from 'react';
import { useFacilityModel, useDemoStore } from '@/lib/store';
import { SectionCard } from '@/components/common/SectionCard';
import { BasisSelector } from '@/components/insurance/BasisSelector';
import { GapBars } from '@/components/insurance/GapBars';
import { GapTable } from '@/components/insurance/GapTable';
import { PolicyScheduleCard } from '@/components/insurance/PolicyScheduleCard';
import { Disclaimer } from '@/components/common/Disclaimer';
import { Metric } from '@/components/common/Metric';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';
import type { FacilityId } from '@/lib/types';
import { perilLabel } from '@/lib/format';

export default function InsuranceAdequacyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): JSX.Element {
  const facilityId = React.use(params).id as FacilityId;
  const model = useFacilityModel(facilityId);
  const { insurance, scenarios } = model;
  const { setInsuranceBasis } = useDemoStore();

  const { active, policy } = insurance;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold font-display text-ink">Insurance</h1>

          </div>
          <p className="text-xs text-muted-foreground">
            What the factory could lose, against what its policy would pay.
          </p>
        </div>
      </div>

      {/* Basis Selector */}
      <BasisSelector
        scenarios={scenarios.map((v) => v.scenario)}
        basis={active.basis}
        onChange={(basis) => setInsuranceBasis(facilityId, basis)}
      />

      {/* Uninsured Peril Alert */}
      {!active.perilCovered && (
        <Alert className="border-red-500/40 bg-red-950/40 py-2 text-xs text-red-100">
          <AlertTriangle className="w-4 h-4 text-red-600" />
          <AlertTitle className="font-bold">This scenario may be uninsured</AlertTitle>
          <AlertDescription className="text-xs leading-relaxed">
            {active.peril ? perilLabel(active.peril) : 'This hazard'} is not covered by the illustrative policy schedule. The full scenario loss is shown as a potential protection gap; review it with an adviser.
          </AlertDescription>
        </Alert>
      )}

      {/* Headline Metric Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Metric
          label="Could lose"
          tracked={active.totals.exposure}
          kind="inr"
          size="md"
          facilityId={facilityId}
          caption="Before any insurance"
        />
        <Metric
          label="Policy would pay"
          tracked={active.totals.protection}
          kind="inr"
          size="md"
          facilityId={facilityId}
          caption="After limits and what you pay first"
        />
        <Metric
          label="Not insured"
          tracked={active.totals.gap}
          kind="inr"
          size="md"
          facilityId={facilityId}
          caption="Check with an adviser"
        />
      </div>

      {/* Gap bars */}
      <SectionCard
        title="Paid and not paid, by type of loss"

        description="Red is the part the policy would not pay."
      >
        <GapBars gap={active} />
      </SectionCard>

      {/* Detailed Coverage Class Gap Table */}
      <SectionCard
        title="The same figures in a table"

        description="Includes policy limits, storm and flood limits, and waiting days."
      >
        <GapTable gap={active} facilityId={facilityId} />
      </SectionCard>

      {/* Limits */}
      <SectionCard
        title="What the policy says"

        description="Terms of the made-up policy used in this example."
      >
        <PolicyScheduleCard policy={policy} />
      </SectionCard>

      {/* Mandatory Insurance Disclaimer */}
      <div className="pt-2">
        <Disclaimer variant="insurance" />
      </div>
    </div>
  );
}

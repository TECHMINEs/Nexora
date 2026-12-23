'use client';

import type { JSX } from 'react';
import React, { useState } from 'react';
import { useDemoStore, useFacilityModel } from '@/lib/store';
import { SectionCard } from '@/components/common/SectionCard';
import { StateMachineDiagram } from '@/components/lifecycle/StateMachineDiagram';
import { ModeCards } from '@/components/lifecycle/ModeCards';
import { BcpPanel } from '@/components/lifecycle/BcpPanel';
import { DrillTable } from '@/components/lifecycle/DrillTable';
import { Metric } from '@/components/common/Metric';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FACILITY_IDS, getFacility } from '@/data';
import type { FacilityId, EventState } from '@/lib/types';

export default function LifecyclePage(): JSX.Element {
  const { state } = useDemoStore();
  const [selectedFacilityId, setSelectedFacilityId] = useState<FacilityId>('fac-wb-metal');

  const model = useFacilityModel(selectedFacilityId);
  const { preparedness, bcp, drills } = model;

  const currentReplayState = state.replay.eventState;
  const visitedStates: EventState[] = ['NORMAL'];
  state.replay.log.forEach((l) => {
    if (!visitedStates.includes(l.to)) visitedStates.push(l.to);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold font-display text-ink">Response plan</h1>

          </div>
          <p className="text-xs text-muted-foreground">
            Who takes charge at each stage, and whether the team is ready.
          </p>
        </div>

        {/* Facility Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground">Factory:</span>
          <Select
            value={selectedFacilityId}
            onValueChange={(val) => setSelectedFacilityId(val as FacilityId)}
          >
            <SelectTrigger className="w-[240px] h-8 text-xs bg-card font-medium">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FACILITY_IDS.map((fid) => {
                const f = getFacility(fid);
                return (
                  <SelectItem key={fid} value={fid} className="text-xs">
                    {f.name}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Metric
          label="Preparedness"
          tracked={preparedness}
          kind="score100"
          size="md"
          facilityId={selectedFacilityId}
          caption="Safety checks, weighted by proof"
        />
        <Metric
          label="Critical Processes"
          tracked={{
            value: bcp.criticalProcesses.length,
            confidence: 0.8,
            sourceIds: [bcp.sourceId],
            assumptionIds: ['ASM-15'],
            section: '§6.9',
          }}
          kind="count"
          size="md"
          facilityId={selectedFacilityId}
          caption="Must restart first"
        />
        <Metric
          label="Overdue Drills"
          tracked={{
            value: drills.filter((d) => d.overdue).length,
            confidence: 0.8,
            sourceIds: [bcp.sourceId],
            assumptionIds: ['ASM-15'],
            section: '§6.10',
          }}
          kind="count"
          size="md"
          facilityId={selectedFacilityId}
          caption="Action required"
        />
        <Metric
          label="Unassigned Roles"
          tracked={{
            value: bcp.roles.filter((r) => !r.assigned).length,
            confidence: 0.8,
            sourceIds: [bcp.sourceId],
            assumptionIds: ['ASM-15'],
            section: '§40',
          }}
          kind="count"
          size="md"
          facilityId={selectedFacilityId}
          caption="Gaps in shift cover"
        />
      </div>

      {/* State Machine Transition Diagram */}
      <SectionCard
        title="Who is in charge, stage by stage"

        description="Seven stages from normal to lessons learned. The highlighted stage follows the replay."
      >
        <StateMachineDiagram
          current={currentReplayState}
          visited={visitedStates}
        />
      </SectionCard>

      {/* Four Operating Modes */}
      <SectionCard
        title="Four kinds of work"

        description="Preparing, preventing, responding and recovering."
      >
        <ModeCards facilityId={selectedFacilityId} current={currentReplayState} />
      </SectionCard>

      {/* BCP Processes & Roles */}
      <SectionCard
        title="Restart targets and shift roles"

        description="How soon each process must restart, and who holds each emergency role."
      >
        <BcpPanel bcp={bcp} />
      </SectionCard>

      {/* Testing & Drills Registry */}
      <SectionCard
        title="Drills"

        description="When each drill last ran, how it went, and what is overdue."
      >
        <DrillTable drills={drills} facilityId={selectedFacilityId} />
      </SectionCard>
    </div>
  );
}

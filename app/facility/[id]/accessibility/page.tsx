'use client';

import type { JSX } from 'react';
import React from 'react';
import { useFacilityModel, useDemoStore } from '@/lib/store';
import { SectionCard } from '@/components/common/SectionCard';
import { SchematicMap } from '@/components/facility/SchematicMap';
import { ResourceTable } from '@/components/access/ResourceTable';
import { ResponseDecomposition } from '@/components/access/ResponseDecomposition';
import { AccessibilityScoreCard } from '@/components/access/AccessibilityScoreCard';
import { IncidentSelector } from '@/components/access/IncidentSelector';
import { Metric } from '@/components/common/Metric';
import { EmptyState } from '@/components/common/EmptyState';
import { InsufficientData } from '@/components/common/InsufficientData';
import type { FacilityId } from '@/lib/types';

export default function EmergencyAccessibilityPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): JSX.Element {
  const facilityId = React.use(params).id as FacilityId;
  const model = useFacilityModel(facilityId);
  const { accessibility, facility, incidentType } = model;
  const { setIncidentType } = useDemoStore();

  const currentSelection = accessibility.selections[incidentType];

  // Check if any resource has insufficient P90 observations
  const hasInsufficientP90 = accessibility.resources.some((r) => r.insufficient.includes('P90'));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold font-display text-ink">Emergency Accessibility</h1>

          </div>
          <p className="text-xs text-muted-foreground">
            How quickly ambulances and fire engines could reach the site, and which ones suit each emergency.
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Metric
          label="Access score"
          tracked={accessibility.score}
          kind="score100"
          band={accessibility.band}
          size="md"
          facilityId={facilityId}
          caption={accessibility.partial ? 'Partial: reliability excluded' : 'Multi-factor composite score'}
        />
        <Metric
          label="Ways in"
          tracked={{
            value: facility.accessRoutes,
            confidence: 0.8,
            sourceIds: ['S-OSM-ROADS'],
            assumptionIds: ['ASM-10'],
            section: '§45',
          }}
          kind="count"
          size="md"
          facilityId={facilityId}
          caption="Separate roads to the site"
        />
        <Metric
          label="Skills needed"
          tracked={{
            value: facility.requiredCapabilities.length,
            confidence: 0.9,
            sourceIds: ['S-OSM-ROADS'],
            assumptionIds: ['ASM-10'],
            section: '§74.1',
          }}
          kind="count"
          size="md"
          facilityId={facilityId}
          caption={facility.primaryIncident === 'hazmat' ? 'Hazmat triage' : 'Medical triage'}
        />
        <Metric
          label="Nearby responders"
          tracked={{
            value: accessibility.resources.length,
            confidence: 0.9,
            sourceIds: ['S-OSM-ROADS'],
            assumptionIds: ['ASM-11'],
            section: '§45',
          }}
          kind="count"
          size="md"
          facilityId={facilityId}
          caption="Ambulance & fire bases"
        />
      </div>

      {hasInsufficientP90 && (
        <InsufficientData
          metric="Total P90 Percentile Transit Time"
          required="n ≥ 6 observations"
          available={`${accessibility.resources[0]?.n ?? 0} observations`}
        />
      )}

      {/* Incident Triage Simulation */}
      <IncidentSelector
        value={incidentType}
        onChange={(t) => setIncidentType(facilityId, t)}
        selection={currentSelection}
      />

      {/* Spatial Responder Overlay */}
      <SectionCard
        title="Where responders are based"

        description="Ambulance and fire bases near the site. A sketch, not a map."
      >
        <SchematicMap
          layout={facility.schematic}
          highlightHazard={null}
          showResponders={true}
          selectedResourceId={currentSelection.selectedResourceId}
          caption={`Selected unit: ${currentSelection.selectedResourceId ?? 'None'} — Highlighted on route network`}
        />
      </SectionCard>

      {/* Capability Matched Resource Table */}
      <SectionCard
        title="Recorded response times"

        description="Sample records. Half of responses are faster than P50, and nine in ten are faster than P90."
      >
        {currentSelection.selectedResourceId === null && incidentType === 'hazmat' ? (
          <div className="space-y-4">
            <EmptyState
              title="No responder here can handle chemicals"
              reason="None of the listed units is equipped for a chemical fire or leak."
              nextStep="Ask the district disaster authority who would come"
            />
            <ResourceTable stats={accessibility.resources} facilityId={facilityId} />
          </div>
        ) : (
          <ResourceTable stats={accessibility.resources} facilityId={facilityId} />
        )}
      </SectionCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionCard
          title="Response Time Breakdown"

          description="Time to take the call, get the crew moving, and drive."
        >
          <ResponseDecomposition stats={accessibility.resources} />
        </SectionCard>

        <SectionCard
          title="How the access score is made"

          description="Five factors, each with its own weight."
        >
          <AccessibilityScoreCard result={accessibility} facilityId={facilityId} />
        </SectionCard>
      </div>
    </div>
  );
}

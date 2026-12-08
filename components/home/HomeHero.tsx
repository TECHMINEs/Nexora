'use client';

import { useTr } from '@/lib/i18n';
import React, { useState } from 'react';
import Link from 'next/link';
import { initialDemoState } from '@/lib/store';
import { buildFacilityModel } from '@/lib/model';
import { scenarioGap } from '@/lib/engines/insurance';
import { formatINR } from '@/lib/format';
import { LossBar } from './LossBar';

// The home page always shows the untouched samples, whatever a visitor has changed elsewhere.
const SEED = initialDemoState();
const metal = buildFacilityModel('fac-wb-metal', SEED);
const polymer = buildFacilityModel('fac-vz-polymer', SEED);

const CASES = [
  { id: 'sb1-release', tab: 'Gas release' },
  { id: 'sa2-cyclone', tab: 'Cyclone' },
  { id: 'sa1-rainfall', tab: 'Heavy rain' },
] as const;

export function HomeHero(): JSX.Element {
  const tr = useTr();
  const [caseId, setCaseId] = useState<string>(CASES[0].id);

  const model = caseId.startsWith('sb') ? polymer : metal;
  const view = model.scenarios.find((v) => v.scenario.id === caseId)!;
  const today = model.insurance.byScenario[caseId].totals;
  const planned = scenarioGap(model.insurance.policy, view.committed).totals;
  const max = Math.max(view.gross.total.value, view.residual.total.value, view.committed.total.value);
  const saved = view.residual.total.value - view.committed.total.value;

  return (
    <section className="grid items-center gap-8 py-4 xl:grid-cols-[1.05fr_1fr] xl:gap-12 xl:py-10">
      <div>
        <h1 className="max-w-2xl font-display text-4xl font-bold leading-[1.08] text-white sm:text-5xl">
          {tr('Know what a disaster would cost your factory, ')}<span className="text-brand-500">{tr('before it hits.')}</span>
        </h1>
        <p className="mt-5 max-w-xl text-base leading-relaxed text-body">
          {tr('Nexora estimates the loss from floods, cyclones, outages, fires and gas releases, shows how much your insurance would not pay, and ranks the fixes that save the most.')}
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/assess" className="tm-btn tm-btn--solid">{tr('Assess your factory')}</Link>
          <a href="#choose-facility" className="tm-btn">{tr('Explore a sample')}</a>
        </div>
        <p className="mt-4 text-sm text-dim">{tr('Free, no sign-up. Your figures stay in your browser.')}</p>
      </div>

      <div className="border border-line bg-card p-5 sm:p-6">
        <div className="grid grid-cols-3 border border-line" role="group" aria-label="Choose a disaster">
          {CASES.map((c) => (
            <button key={c.id} type="button" aria-pressed={caseId === c.id} onClick={() => setCaseId(c.id)}
              className={`min-h-11 px-2 text-sm font-bold ${caseId === c.id ? 'bg-brand-500 text-black' : 'bg-black text-dim hover:text-white'}`}>
              {tr(c.tab)}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <p className="mt-5 text-sm text-dim">{model.facility.name}, sample data</p>
          <p className="mt-1 font-display text-xl font-bold text-white">
            {tr('{a} uninsured, {n} days shut', { a: formatINR(today.gap.value), n: view.residual.effective.downtimeDays })}
          </p>
          <div className="mt-5 space-y-4">
            <LossBar label="Loss today" insured={today.protection.value} uninsured={today.gap.value} max={max} />
            <LossBar label="After planned actions" insured={planned.protection.value} uninsured={planned.gap.value} max={max} />
          </div>
          <p className="mt-4 border-t border-line pt-4 text-sm text-body">
            {saved > 0
              ? tr('Finishing the planned actions would cut this loss by {a}.', { a: formatINR(saved) })
              : tr('None of the planned actions reduce this loss any further yet.')}
          </p>
        </div>
      </div>
    </section>
  );
}

'use client';

import type { JSX } from 'react';
import { useTr } from '@/lib/i18n';
import React, { useEffect, useState } from 'react';
import { contactRoles, useBuilding } from '@/lib/buildings';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { HAZARD_LABEL, HAZARDS, type AssessedHazard } from '@/lib/engines/assessment';
import { emergencyPlan, type PlanStage } from '@/lib/engines/emergencyPlan';

const NUMBERS = [['Any emergency', '112'], ['Fire', '101'], ['Ambulance', '108'], ['Disaster helpline', '1078']];
const STAGES: Record<AssessedHazard, [PlanStage, string][]> = {
  flood: [['now', 'Do this month'], ['before', 'When a warning comes'], ['during', 'While it happens'], ['after', 'Afterwards']],
  cyclone: [['now', 'Do this month'], ['before', 'When a warning comes'], ['during', 'While it happens'], ['after', 'Afterwards']],
  earthquake: [['now', 'Do this month'], ['before', 'Have ready'], ['during', 'While it shakes'], ['after', 'Afterwards']],
  fire: [['now', 'Do this month'], ['before', 'Every day'], ['during', 'If a fire starts'], ['after', 'Afterwards']],
  power: [['now', 'Do this month'], ['before', 'Have ready'], ['during', 'While power is out'], ['after', 'When power returns']],
};

export default function PlanPage(): JSX.Element {
  const tr = useTr();
  const { ready, site, update } = useBuilding();
  const { isExample, planDone: done, contacts } = site;
  const input = isExample ? null : site.input;
  const [hazard, setHazard] = useState<AssessedHazard>('flood');
  const setDone = (change: (p: string[]) => string[]) => update((f) => ({ ...f, planDone: change(f.planDone) }));

  // Open on the hazard the visitor rated highest, unless a link asked for one.
  useEffect(() => {
    if (!ready) return;
    const asked = HAZARDS.find((h) => window.location.hash === `#${h}`);
    setHazard(asked ?? (input && (HAZARDS.find((h) => input[h] === 'high') ?? HAZARDS.find((h) => input[h] === 'medium'))) ?? 'flood');
  }, [ready, site.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const tasks = emergencyPlan(hazard, site.input);
  const prep = tasks.filter((t) => t.stage === 'now');
  const prepared = prep.filter((t) => done.includes(t.id)).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">{input?.name ? tr('{h} plan for {n}', { h: tr(HAZARD_LABEL[hazard]), n: input.name }) : tr('{h} plan', { h: tr(HAZARD_LABEL[hazard]) })}</h1>
        <p className="mt-2 max-w-2xl text-base text-body">
          {input ? tr('Built from your answers. Print it and put it on the wall.') : <>{tr('This is the plan for a typical house.')} <Link href="/assess" className="font-bold text-brand-500 underline">{tr('Make it yours')}</Link></>}
        </p>
      </div>
      <div className="no-print grid grid-cols-2 border border-line sm:grid-cols-5" role="group" aria-label={tr('Choose a disaster')}>
        {HAZARDS.map((h) => (
          <button key={h} type="button" aria-pressed={hazard === h} onClick={() => setHazard(h)}
            className={`min-h-11 px-3 text-sm font-bold ${hazard === h ? 'bg-brand-500 text-black' : 'bg-black text-dim hover:text-white'}`}>{tr(HAZARD_LABEL[h])}</button>
        ))}
      </div>
      {prep.length > 0 && (
        <div className="no-print" aria-live="polite">
          <p className="text-base text-body">{tr('{a} of {b} jobs for this month done', { a: prepared, b: prep.length })}</p>
          <div className="mt-2 h-2 bg-panel-2" aria-hidden><div className="h-full bg-brand-500 transition-[width] motion-reduce:transition-none" style={{ width: `${(100 * prepared) / prep.length}%` }} /></div>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {STAGES[hazard].map(([stage, title]) => {
          const list = tasks.filter((t) => t.stage === stage);
          return list.length === 0 ? null : (
            <section key={stage} className="break-inside-avoid border border-line bg-card p-5">
              <h2 className="font-display text-lg font-bold text-white">{tr(title)}</h2>
              <ul className="mt-3 space-y-1">
                {list.map((t) => (
                  <li key={t.id}>
                    <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2 text-base text-body">
                      <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-brand-500" checked={done.includes(t.id)}
                        onChange={(e) => setDone((p) => (e.target.checked ? [...p, t.id] : p.filter((x) => x !== t.id)))} />
                      <span className={done.includes(t.id) ? 'line-through opacity-60' : ''}>{tr(t.text)}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        <section className="break-inside-avoid border border-line bg-card p-5">
          <h2 className="font-display text-lg font-bold text-white">{tr('Emergency numbers')}</h2>
          <dl className="mt-3 space-y-2">
            {NUMBERS.map(([label, n]) => (
              <div key={n} className="flex items-baseline justify-between"><dt className="text-base text-body">{tr(label)}</dt><dd className="font-display text-xl font-bold"><a href={`tel:${n}`} className="text-brand-500">{n}</a></dd></div>
            ))}
          </dl>
        </section>
        <section className="break-inside-avoid border border-line bg-card p-5">
          <h2 className="font-display text-lg font-bold text-white">{tr('Your people')}</h2>
          <div className="mt-3 grid gap-3">
            {contactRoles(site.input.use).map((role, n) => (
              <label key={role} className="text-sm font-medium text-body">{tr(role)}
                <Input className="mt-1 h-11 bg-black text-base" maxLength={80} placeholder={tr('Name and phone')} value={contacts[n]} onChange={(e) => update((f) => ({ ...f, contacts: f.contacts.map((c, k) => (k === n ? e.target.value : c)) }))} />
              </label>
            ))}
          </div>
        </section>
      </div>
      <div className="no-print flex flex-wrap gap-3">
        <button type="button" className="tm-btn tm-btn--solid" onClick={() => window.print()}>{tr('Print this plan')}</button>
        <button type="button" className="tm-btn" onClick={() => setDone(() => [])}>{tr('Untick everything')}</button>
      </div>
      <p className="text-sm text-dim">{tr('General guidance, not a certified safety plan. Your ticks and contacts stay in this browser, and this page opens without internet once you have visited it.')}</p>
    </div>
  );
}

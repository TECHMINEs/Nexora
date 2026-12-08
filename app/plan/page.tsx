'use client';

import { useTr } from '@/lib/i18n';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { EXAMPLE_INPUT, HAZARD_LABEL, sanitizeInput, type AssessedHazard, type AssessmentInput } from '@/lib/engines/assessment';
import { emergencyPlan, type PlanStage } from '@/lib/engines/emergencyPlan';

const KEY = 'nexora-plan-v1';
const HAZARDS: AssessedHazard[] = ['flood', 'cyclone', 'fire', 'power'];
const ROLES = ['Person in charge', 'Night shift lead', 'Electrician', 'Insurer'];
const NUMBERS = [['Any emergency', '112'], ['Fire', '101'], ['Ambulance', '108'], ['Disaster helpline', '1078']];
const STAGES: Record<AssessedHazard, [PlanStage, string][]> = {
  flood: [['now', 'Do this month'], ['before', 'When a warning comes'], ['during', 'While it happens'], ['after', 'Afterwards']],
  cyclone: [['now', 'Do this month'], ['before', 'When a warning comes'], ['during', 'While it happens'], ['after', 'Afterwards']],
  fire: [['now', 'Do this month'], ['before', 'Every day'], ['during', 'If a fire starts'], ['after', 'Afterwards']],
  power: [['now', 'Do this month'], ['before', 'Have ready'], ['during', 'While power is out'], ['after', 'When power returns']],
};

export default function PlanPage(): JSX.Element {
  const tr = useTr();
  const [input, setInput] = useState<AssessmentInput | null>(null);
  const [hazard, setHazard] = useState<AssessedHazard>('flood');
  const [done, setDone] = useState<string[]>([]);
  const [contacts, setContacts] = useState<string[]>(ROLES.map(() => ''));
  const [loaded, setLoaded] = useState(false);

  // Each saved item is read on its own, so one damaged entry can't lose the other.
  useEffect(() => {
    try {
      const own = localStorage.getItem('nexora-assessment-v1');
      if (own) {
        const i = sanitizeInput(JSON.parse(own));
        setInput(i);
        setHazard(HAZARDS.find((h) => i[h] === 'high') ?? HAZARDS.find((h) => i[h] === 'medium') ?? 'flood');
      }
    } catch {}
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
      if (Array.isArray(saved.done)) setDone(saved.done.filter((x: unknown) => typeof x === 'string'));
      if (Array.isArray(saved.contacts)) setContacts(ROLES.map((_, n) => (typeof saved.contacts[n] === 'string' ? saved.contacts[n] : '')));
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify({ done, contacts })); } catch {}
  }, [loaded, done, contacts]);

  const tasks = emergencyPlan(hazard, input ?? EXAMPLE_INPUT);
  const prep = tasks.filter((t) => t.stage === 'now');
  const ready = prep.filter((t) => done.includes(t.id)).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">{input?.name ? tr('{h} plan for {n}', { h: tr(HAZARD_LABEL[hazard]), n: input.name }) : tr('{h} plan', { h: tr(HAZARD_LABEL[hazard]) })}</h1>
        <p className="mt-2 max-w-2xl text-base text-body">
          {input ? tr('Built from your factory’s answers. Print it and put it on the wall.') : <>{tr('This is an example.')} <Link href="/assess" className="font-bold text-brand-500 underline">{tr('Assess your factory')}</Link></>}
        </p>
      </div>
      <div className="no-print grid grid-cols-2 border border-line sm:grid-cols-4" role="group" aria-label="Choose a disaster">
        {HAZARDS.map((h) => (
          <button key={h} type="button" aria-pressed={hazard === h} onClick={() => setHazard(h)}
            className={`min-h-11 px-3 text-sm font-bold ${hazard === h ? 'bg-brand-500 text-black' : 'bg-black text-dim hover:text-white'}`}>{tr(HAZARD_LABEL[h])}</button>
        ))}
      </div>
      {prep.length > 0 && (
        <div className="no-print" aria-live="polite">
          <p className="text-base text-body">{tr('{a} of {b} jobs for this month done', { a: ready, b: prep.length })}</p>
          <div className="mt-2 h-2 bg-panel-2" aria-hidden><div className="h-full bg-brand-500 transition-[width] motion-reduce:transition-none" style={{ width: `${(100 * ready) / prep.length}%` }} /></div>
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
                      <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-[#FF2626]" checked={done.includes(t.id)}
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
            {ROLES.map((role, n) => (
              <label key={role} className="text-sm font-medium text-body">{tr(role)}
                <Input className="mt-1 h-11 bg-black text-base" maxLength={80} placeholder={tr('Name and phone')} value={contacts[n]} onChange={(e) => setContacts((p) => p.map((c, k) => (k === n ? e.target.value : c)))} />
              </label>
            ))}
          </div>
        </section>
      </div>
      <div className="no-print flex flex-wrap gap-3">
        <button type="button" className="tm-btn tm-btn--solid" onClick={() => window.print()}>{tr('Print this plan')}</button>
        <button type="button" className="tm-btn" onClick={() => setDone([])}>{tr('Untick everything')}</button>
      </div>
      <p className="text-sm text-dim">{tr('General guidance, not a certified safety plan. Your ticks and contacts stay in this browser.')}</p>
    </div>
  );
}

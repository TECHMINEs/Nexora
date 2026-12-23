'use client';

import type { JSX } from 'react';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useBuilding } from '@/lib/buildings';
import { useTr } from '@/lib/i18n';
import { assess, candidates, EXAMPLE_INPUT, HAZARD_LABEL, type AssessedHazard, type AssessmentInput } from '@/lib/engines/assessment';
import { formatINR } from '@/lib/format';

// Costs are illustrative game values, in lakh rupees.
const BUDGET = 20;
const FIXES: { id: string; title: string; cost: number; patch: Partial<AssessmentInput> }[] = [
  { id: 'raise', title: 'Raise the machines', cost: 12, patch: { equipmentOnGround: false } },
  { id: 'roof', title: 'Strengthen the roof', cost: 8, patch: { weakRoof: false } },
  { id: 'fire', title: 'Test the fire systems', cost: 7, patch: { fireTested: true } },
  { id: 'drain', title: 'Fix the drains', cost: 6, patch: { waterlogging: false } },
  { id: 'backup', title: '48 hours of backup power', cost: 5, patch: { backupHours: 48 } },
  { id: 'buffer', title: 'Two weeks of supplies', cost: 4, patch: { supplierBufferDays: 14 } },
];
const HAZARDS: AssessedHazard[] = ['flood', 'cyclone', 'fire', 'power'];
const BASE: AssessmentInput = { ...EXAMPLE_INPUT, flood: 'high', cyclone: 'high', fire: 'medium', power: 'high' };

function lossWith(base: AssessmentInput, ids: string[], hazard: AssessedHazard): number {
  const input = Object.assign({}, base, ...FIXES.filter((f) => ids.includes(f.id)).map((f) => f.patch));
  return assess(input).outcomes.find((o) => o.hazard === hazard)!.loss;
}
const costOf = (ids: string[]) => FIXES.filter((f) => ids.includes(f.id)).reduce((s, f) => s + f.cost, 0);

/** Cheapest possible loss for this disaster, over every affordable set of fixes. */
function bestLoss(base: AssessmentInput, hazard: AssessedHazard): number {
  let best = Infinity;
  for (let m = 0; m < 1 << FIXES.length; m++) {
    const ids = FIXES.filter((_, i) => m & (1 << i)).map((f) => f.id);
    if (costOf(ids) <= BUDGET) best = Math.min(best, lossWith(base, ids, hazard));
  }
  return best;
}

function Scene({ hazard, t, picks }: { hazard: AssessedHazard | null; t: number; picks: string[] }): JSX.Element {
  const has = (id: string) => picks.includes(id);
  const dark = hazard === 'power' && !has('backup') ? 0.75 * t : 0;
  const water = hazard === 'flood' ? t * (has('drain') ? 40 : 70) : 0;
  const lift = has('raise') ? 45 : 0;
  return (
    <svg viewBox="0 0 400 220" className="block w-full border border-line bg-black" role="img" aria-label={hazard ? `${HAZARD_LABEL[hazard]} hitting the site` : 'The building before the disaster'}>
      <rect y="190" width="400" height="30" fill="rgb(var(--k-panel2))" />
      <path d="M90 190V100l55-28v28l55-28v28l55-28v28h55v90z" fill="rgb(var(--k-panel))" stroke="rgb(var(--k-dim))" strokeWidth="2" transform={hazard === 'cyclone' && !has('roof') ? `rotate(${-3 * t} 310 190)` : undefined} />
      {has('roof') && <path d="M90 100l55-28v28l55-28v28l55-28v28h55" fill="none" stroke="rgb(var(--k-fg))" strokeWidth="4" />}
      {[115, 175, 235].map((x) => (
        <g key={x}>
          {lift > 0 && <rect x={x} y="145" width="34" height="45" fill="rgb(var(--k-stroke))" />}
          <rect x={x} y={162 - lift} width="34" height="28" fill="var(--p-lit)" />
        </g>
      ))}
      {has('drain') && <path d="M320 196h70" stroke="rgb(var(--k-fg))" strokeWidth="4" strokeDasharray="8 5" />}
      {has('buffer') && [0, 1].map((i) => <rect key={i} x={282} y={168 - i * 22} width="20" height="20" fill="rgb(var(--k-dim))" />)}
      {has('backup') && <rect x="36" y="160" width="36" height="30" fill="none" stroke="rgb(var(--k-ok))" strokeWidth="2" />}
      {has('fire') && <circle cx="270" cy="125" r="6" fill="rgb(var(--k-red))" />}
      {hazard === 'flood' && <rect x="0" y={190 - water} width="400" height={water + 30} fill="rgb(var(--k-fg))" opacity="0.4" />}
      {hazard === 'cyclone' && Array.from({ length: 14 }, (_, i) => {
        const x = ((i * 97 + t * 1600) % 520) - 100;
        return <path key={i} d={`M${x} ${15 + i * 13}h70`} stroke="rgb(var(--k-fg))" strokeWidth="2" opacity={0.6 * Math.sin(Math.PI * t) + 0.1} />;
      })}
      {hazard === 'fire' && [130, 180, 225, 275].slice(0, has('fire') ? 1 : 4).map((x, i) => {
        const h = (50 + i * 12) * t * (0.9 + 0.1 * Math.sin(t * 60 + i));
        return <path key={x} d={`M${x - 18} 190Q${x - 14} ${190 - h / 2} ${x} ${190 - h}Q${x + 14} ${190 - h / 2} ${x + 18} 190z`} fill="rgb(var(--k-red))" opacity="0.85" />;
      })}
      <rect width="400" height="220" fill="#0a0e12" opacity={dark} />
    </svg>
  );
}

export default function DrillPage(): JSX.Element {
  const tr = useTr();
  const { site } = useBuilding();
  const [mine, setMine] = useState(false);
  const [picks, setPicks] = useState<string[]>([]);
  // A visitor's own site only offers the hazards it faces and the fixes it still needs.
  const ownHazards = site.isExample ? [] : assess(site.input).outcomes.filter((o) => o.loss > 0 && o.hazard !== 'earthquake').map((o) => o.hazard);
  const own = mine && ownHazards.length > 0;
  const base = own ? site.input : BASE;
  const needed = new Set(candidates(base).filter((c) => c.when).map((c) => c.id));
  const fixes = FIXES.filter((f) => needed.has(f.id));
  const [hazard, setHazard] = useState<AssessedHazard | null>(null);
  const [t, setT] = useState(0);
  const left = BUDGET - costOf(picks);
  const done = hazard !== null && t >= 1;

  useEffect(() => {
    if (!hazard) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setT(1); return; }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.max(0, Math.min(1, (now - start) / 4500));
      setT(p);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [hazard]);

  const bare = hazard ? lossWith(base, [], hazard) : 0;
  const loss = hazard ? lossWith(base, picks, hazard) : 0;
  const best = done && hazard ? bestLoss(base, hazard) : 0;
  const score = done ? (bare - best > 0 ? Math.round((100 * (bare - loss)) / (bare - best)) : 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">{tr('Disaster drill')}</h1>
        <p className="mt-2 max-w-2xl text-base text-body">{tr('You have ₹{n} lakh to protect this building, and you don’t know what is coming. Spend it, then face a random disaster.', { n: BUDGET })}</p>
      </div>
      {ownHazards.length > 0 && (
        <div className="grid max-w-md grid-cols-2 border border-line" role="group" aria-label={tr('Which building to protect')}>
          {[[false, tr('Example building')], [true, site.input.name || tr('My building')]].map(([v, label]) => (
            <button key={String(v)} type="button" aria-pressed={own === v} disabled={hazard !== null} onClick={() => { setMine(v as boolean); setPicks([]); }}
              className={`min-h-11 truncate px-3 text-sm font-bold disabled:opacity-60 ${own === v ? 'bg-white text-black' : 'bg-black text-dim hover:text-white'}`}>{label}</button>
          ))}
        </div>
      )}
      <div className="grid items-start gap-6 xl:grid-cols-[1.3fr_1fr]">
        <div>
          <Scene hazard={hazard} t={t} picks={picks} />
          {hazard && (
            <div className="mt-4">
              <p className="text-base text-body">{tr('{h} loss', { h: tr(HAZARD_LABEL[hazard]) })}</p>
              <p className="font-display text-5xl font-bold tabular-nums text-brand-500">{formatINR(Math.round(loss * t))}</p>
            </div>
          )}
          <div aria-live="polite">
            {done && hazard && (
              <p className="mt-3 max-w-xl text-base text-body">
                <strong className="text-white">{tr('You scored {n} out of 100.', { n: score })}</strong> {tr('Doing nothing would have cost {a}, so you saved {b}. The best plan for this disaster saves {c}.', { a: formatINR(bare), b: formatINR(bare - loss), c: formatINR(bare - best) })}
              </p>
            )}
          </div>
        </div>
        <section className="border border-line bg-card p-5">
          <h2 className="font-display text-lg font-bold text-white">{tr('₹{n} lakh left', { n: left })}</h2>
          <div className="mt-4 grid gap-2">
            {fixes.map((f) => {
              const on = picks.includes(f.id);
              return (
                <button key={f.id} type="button" aria-pressed={on} disabled={hazard !== null || (!on && f.cost > left)}
                  onClick={() => setPicks((p) => (on ? p.filter((x) => x !== f.id) : [...p, f.id]))}
                  className={`flex min-h-11 justify-between gap-3 border px-4 py-2.5 text-left text-sm font-bold ${on ? 'border-brand-500 bg-brand-500 text-black' : 'border-line bg-black text-white hover:border-white disabled:opacity-40'}`}>
                  <span>{tr(f.title)}</span><span className="shrink-0">₹{f.cost} {tr('lakh')}</span>
                </button>
              );
            })}
          </div>
          {hazard === null ? (
            <button type="button" className="tm-btn tm-btn--solid mt-5 w-full" onClick={() => { const from = own ? ownHazards : HAZARDS; setHazard(from[Math.floor(Math.random() * from.length)]); }}>{tr('Face the disaster')}</button>
          ) : (
            <button type="button" className="tm-btn mt-5 w-full" disabled={!done} onClick={() => { setHazard(null); setT(0); }}>{tr('Play again')}</button>
          )}
          <p className="mt-3 text-sm text-dim">{tr('Fix costs are made up for the game.')} <Link href={site.isExample ? '/assess' : '/actions'} className="underline hover:text-white">{tr(site.isExample ? 'Check a building' : 'Open your action list')}</Link></p>
        </section>
      </div>
    </div>
  );
}

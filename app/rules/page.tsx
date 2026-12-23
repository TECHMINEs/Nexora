'use client';

import type { JSX } from 'react';
import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { LengthField, Stepper, Toggle, UnitSwitch } from '@/components/design/Controls';
import { isoDay } from '@/lib/buildings';
import { USES, type BuildingUse } from '@/lib/engines/uses';
import { formatDay } from '@/lib/format';
import { useTr } from '@/lib/i18n';
import { BASELINE, bookById, BOOKS, CHECKED, FIRE_CLAUSE, isStale, needsFireClearance, STILT, type Found, type RuleQuery } from '@/lib/rules';
import { TOWNS, ZONE_FACTOR } from '@/lib/towns';
import { useUnits } from '@/lib/units';

const STANDING = {
  official: 'Read in the government’s own document',
  quoted: 'Read in a court judgment that quotes it',
  reproduced: 'Read in another site’s copy, not the original',
  baseline: 'National code',
} as const;

export default function RulesPage(): JSX.Element {
  const tr = useTr();
  const { len } = useUnits();
  const [id, setId] = useState('up');
  const [use, setUse] = useState<BuildingUse>('house');
  const [w, setW] = useState(12);
  const [d, setD] = useState(18);
  const [road, setRoad] = useState(9);
  const [floors, setFloors] = useState(2);
  const [stilt, setStilt] = useState(false);
  const [town, setTown] = useState('');
  useEffect(() => { const h = window.location.hash.slice(1); if (BOOKS.some((b) => b.id === h)) setId(h); }, []);

  const book = bookById(id), plot = w * d;
  const q = useMemo<RuleQuery>(() => {
    const cover = plot * 0.6;
    return { use, plotW: w, plotD: d, road, floors, units: use === 'apartments' ? floors * 2 : 1, stilt, height: floors * 3.2 + (stilt ? STILT : 0), footprint: cover, floorArea: cover * floors };
  }, [use, w, d, road, floors, stilt, plot]);
  const gaps = book.setbacks(q), p = book.parts;
  const none = tr('Not loaded. Ask your authority.');
  const one = (f: Found<number> | null, show: (n: number) => string) => (f ? { v: show(f.value), c: f.clause, n: f.note } : { v: none, c: '', n: undefined });
  const rows: [string, { v: string; c: string; n?: string }][] = [
    ['Gap in front', gaps ? { v: len(gaps.value.front), c: gaps.clause, n: gaps.note } : { v: none, c: '' }],
    ['Gap at the rear', gaps ? { v: len(gaps.value.rear), c: gaps.clause } : { v: none, c: '' }],
    ['Gaps at the sides', gaps ? { v: `${len(gaps.value.side1)}, ${len(gaps.value.side2)}`, c: gaps.clause } : { v: none, c: '' }],
    ['Total floor area for the plot', one(book.far(q), (n) => tr('{n} times the plot', { n: Number(n.toFixed(2)) }))],
    ['Most of the plot you may cover', book.coverageNote ? { v: tr('Whatever is left after the gaps'), c: book.coverageNote } : one(book.coverage(q), (n) => `${n.toFixed(0)}%`)],
    ['Highest building allowed', one(book.maxHeight(q), len)],
    ['Narrowest road', one(book.minRoad(q), len)],
    ['Width of the stairs', { v: len(p.stair(q)), c: p.clause }],
    ['Longest walk to a way out', { v: len(p.travel(use)), c: p.travelClause }],
    ['Floor to ceiling', { v: len(p.ceiling(use)), c: p.clause }],
    ['Ground floor above the ground', { v: len(p.plinth), c: p.clause }],
    ['Fire service clearance', { v: tr(needsFireClearance(q, book) ? 'Needed' : 'Not normally needed'), c: FIRE_CLAUSE }],
    ['Rainwater harvesting', book.rainwater ? { v: tr(plot >= book.rainwater.value ? 'Needed' : 'Not needed on this plot'), c: book.rainwater.clause } : { v: none, c: '' }],
  ];
  const towns = TOWNS.filter((t) => t.name.toLowerCase().includes(town.trim().toLowerCase()) || t.state.toLowerCase().includes(town.trim().toLowerCase()));
  const select = 'mt-1.5 h-11 w-full border border-line bg-black px-3 text-base text-white';

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">{tr('Building rules')}</h1>
          <p className="mt-2 max-w-2xl text-base text-body">{tr('Look up what a plot allows before you buy it or draw on it. Checked on {d}.', { d: formatDay(CHECKED) })}</p>
        </div>
        <UnitSwitch />
      </div>
      {isStale(isoDay()) && <p role="alert" className="border border-brand-500 bg-card p-4 text-base text-white">{tr('These rules were read over a year ago. Confirm every figure before relying on it.')}</p>}

      <div className="grid items-start gap-6 xl:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="space-y-4 border border-line bg-card p-5">
          <label className="block text-sm font-medium text-body">{tr('Place')}<select className={select} value={id} onChange={(e) => setId(e.target.value)}>{[...BOOKS, BASELINE].map((b) => <option key={b.id} value={b.id}>{b.id === 'in' ? tr(b.state) : b.id === 'blr' ? tr('Bengaluru') : b.id === 'kol' ? tr('Kolkata') : tr(b.state)}</option>)}</select></label>
          <label className="block text-sm font-medium text-body">{tr('Kind of building')}<select className={select} value={use} onChange={(e) => setUse(e.target.value as BuildingUse)}>{USES.filter((u) => u.id !== 'flat').map((u) => <option key={u.id} value={u.id}>{tr(u.label)}</option>)}</select></label>
          <LengthField label="Width, along the road" value={w} min={3} onChange={setW} />
          <LengthField label="Depth, away from the road" value={d} min={3} onChange={setD} />
          <LengthField label="Width of the road" value={road} min={1} max={100} onChange={setRoad} />
          <Stepper label="Number of floors" value={floors} min={1} max={40} onChange={setFloors} />
          <Toggle label="Open parking floor underneath" value={stilt} onChange={setStilt} />
        </div>

        <div className="space-y-5">
          <section className="border border-line bg-card p-5 sm:p-6" aria-live="polite">
            <h2 className="font-display text-xl font-bold text-white">{book.title}, {book.year}</h2>
            <p className="mt-1 text-sm text-body">{tr(STANDING[book.standing])}. <a href={book.source.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">{book.source.label}</a></p>
            <dl className="mt-4 divide-y divide-line border-y border-line">
              {rows.map(([k, r]) => (
                <div key={k} className="grid gap-1 py-3 sm:grid-cols-[14rem_1fr]">
                  <dt className="text-base text-body">{tr(k)}</dt>
                  <dd><span className={`text-base font-medium ${r.v === none ? 'text-dim' : 'text-white'}`}>{r.v}</span>{r.n && <span className="block text-sm text-body">{tr(r.n)}</span>}{r.c && <span className="block text-sm text-dim">{r.c}</span>}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-base text-body"><strong className="text-white">{tr('Not loaded:')}</strong> {tr(book.missing)}</p>
            <p className="mt-2 text-sm text-dim">{tr('Worked out for floors 3.2 m apart covering 60% of the plot. Corner plots, old town centres and approved layouts can have rules of their own.')}</p>
            {book.cities.length > 1 && <p className="mt-2 text-sm text-dim">{tr('Used for {c} and other towns in the same area.', { c: book.cities.map((c) => tr(c)).join(', ') })}</p>}
            <Link href={`/design#use=${use}${book.cities.length ? `&city=${encodeURIComponent(book.cities.find((c) => TOWNS.some((t) => t.name === c)) ?? '')}` : ''}`} className="tm-btn tm-btn--solid mt-5">{tr('Design a building here')}</Link>
          </section>
        </div>
      </div>

      <section className="border border-line bg-card p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold text-white">{tr('Earthquake zone and wind by town')}</h2>
        <p className="mt-1 max-w-3xl text-base text-body">{tr('Zones are from IS 1893 (Part 1):2016. A newer map with a Zone VI was published in 2025 and withdrawn in March 2026, so these are in force again. Wind is from IS 875 (Part 3).')}</p>
        <label className="mt-4 block max-w-sm text-sm font-medium text-body">{tr('Find a town or state')}<input type="search" value={town} onChange={(e) => setTown(e.target.value)} className="mt-1.5 h-11 w-full border border-line bg-black px-3 text-base text-white" /></label>
        <div className="mt-4 max-h-[26rem] overflow-auto border border-line">
          <table className="w-full min-w-[28rem] text-base">
            <thead className="sticky top-0 bg-black"><tr className="text-left text-sm text-dim">{['Town', 'Zone', 'Zone factor', 'Wind'].map((h) => <th key={h} className="px-3 py-2 font-medium">{tr(h)}</th>)}</tr></thead>
            <tbody>{towns.map((t) => <tr key={t.name} className="border-t border-line text-body"><th scope="row" className="px-3 py-2 text-left font-medium text-white">{tr(t.name)} <span className="font-normal text-dim">{t.state !== t.name && t.state}</span></th><td className={`px-3 py-2 ${t.zone === 'V' || t.zone === 'IV' ? 'font-bold text-brand-500' : ''}`}>{t.zone}</td><td className="px-3 py-2 tabular-nums">{ZONE_FACTOR[t.zone].toFixed(2)}</td><td className="px-3 py-2 tabular-nums">{t.wind ? tr('{n} km/h', { n: Math.round(t.wind * 3.6) }) : tr('Not listed')}</td></tr>)}</tbody>
          </table>
          {towns.length === 0 && <p className="p-4 text-base text-body">{tr('That town isn’t in the code’s list. Use the nearest one, or ask a structural engineer.')}</p>}
        </div>
      </section>
    </div>
  );
}

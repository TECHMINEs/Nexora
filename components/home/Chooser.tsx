'use client';

import type { JSX } from 'react';
import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building3D } from '@/components/design/Building3D';
import { siteFacts, townPlace } from '@/components/design/StartDesign';
import { SampleButton } from '@/components/shell/SampleButton';
import { newDesign, requiredSetbacks } from '@/lib/engines/design';
import { GROUPS, USES, profileOf, type BuildingGroup, type BuildingUse } from '@/lib/engines/uses';
import { useTr } from '@/lib/i18n';
import { bookById } from '@/lib/rules';
import { useUnits } from '@/lib/units';

const CITIES = ['Bengaluru', 'Chennai', 'Kochi', 'Ahmedabad', 'Surat', 'Pune', 'Nagpur', 'Lucknow', 'Varanasi', 'Delhi', 'Kolkata', 'Coimbatore', 'Mumbai', 'Hyderabad', 'Bhubaneswar', 'Guwahati', 'Jaipur', 'Patna', 'Visakhapatnam', 'Srinagar'];
const SIZE: Record<BuildingGroup, [number, number, number]> = { home: [12, 18, 9], business: [18, 26, 12], public: [30, 40, 15] };

/** The front door: new or existing, what kind, and where. The drawing beside it is the real designer at work. */
export function Chooser({ heading = true }: { heading?: boolean }): JSX.Element {
  const tr = useTr();
  const router = useRouter();
  const { len, area } = useUnits();
  const [fresh, setFresh] = useState(true);
  const [group, setGroup] = useState<BuildingGroup>('home');
  const [use, setUse] = useState<BuildingUse>('house');
  const [city, setCity] = useState('Bengaluru');
  const kinds = USES.filter((u) => u.group === group && (!fresh || u.id !== 'flat'));
  const shown = kinds.some((k) => k.id === use) ? use : kinds[0].id;

  const design = useMemo(() => {
    const [plotW, plotD, road] = shown === 'apartments' ? [20, 30, 12] : SIZE[group];
    return newDesign({ use: shown === 'flat' ? 'apartments' : shown, ...siteFacts(townPlace(city)!), plotW, plotD, road });
  }, [shown, group, city]);
  const gaps = requiredSetbacks(design);
  const facts = [
    gaps ? tr('{a} in front, {b} at the rear', { a: len(gaps.value.front), b: len(gaps.value.rear) }) : tr('Ask your authority'),
    tr('Zone {z}', { z: design.zone }),
    design.wind ? tr('{n} km/h', { n: Math.round(design.wind * 3.6) }) : tr('Ask your engineer'),
  ];
  const tab = (on: boolean) => `min-h-12 px-3 text-base font-bold ${on ? 'bg-white text-black' : 'bg-black text-dim hover:text-white'}`;
  const select = 'mt-1.5 h-12 w-full border border-line bg-black px-3 text-base text-white';

  return (
    <section className="grid items-center gap-8 xl:grid-cols-[1.05fr_1fr] xl:gap-12">
      <div>
        {heading ? (
          <>
            <h1 className="max-w-xl font-display text-4xl font-bold leading-[1.08] text-white sm:text-5xl">{tr('Build it safe.')} <span className="block text-brand-500">{tr('Keep it safe.')}</span></h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-body">{tr('Plan a new building against your city’s rules, or see what a flood, storm, earthquake or fire would cost the one you have.')}</p>
          </>
        ) : <h2 className="font-display text-2xl font-bold text-white">{tr('Start another building')}</h2>}

        <form className="mt-6 max-w-xl space-y-4 border border-line bg-card p-4 sm:p-5" onSubmit={(e) => { e.preventDefault(); router.push(`${fresh ? '/design' : '/assess'}#use=${shown}&city=${encodeURIComponent(city)}`); }}>
          <div className="grid border border-line sm:grid-cols-2" role="group" aria-label={tr('New or existing')}>
            <button type="button" aria-pressed={fresh} className={tab(fresh)} onClick={() => setFresh(true)}>{tr('I’m planning to build')}</button>
            <button type="button" aria-pressed={!fresh} className={tab(!fresh)} onClick={() => setFresh(false)}>{tr('I have a building')}</button>
          </div>
          <div className="grid grid-cols-3 border border-line" role="group" aria-label={tr('Kind of building')}>
            {GROUPS.map((g) => <button key={g.id} type="button" aria-pressed={group === g.id} className={tab(group === g.id)} onClick={() => setGroup(g.id)}>{tr(g.label)}</button>)}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-body">{tr('What kind?')}
              <select className={select} value={shown} onChange={(e) => setUse(e.target.value as BuildingUse)}>{kinds.map((k) => <option key={k.id} value={k.id}>{tr(k.label)}</option>)}</select>
            </label>
            <label className="text-sm font-medium text-body">{tr('Nearest city')}
              <select className={select} value={city} onChange={(e) => setCity(e.target.value)}>{CITIES.map((c) => <option key={c} value={c}>{tr(c)}</option>)}</select>
            </label>
          </div>
          <button type="submit" className="tm-btn tm-btn--solid w-full">{tr(fresh ? 'Start my design' : 'Check my building')}</button>
          <p className="text-sm text-dim">{tr('Free, no sign-up. You can choose any other town on the next page.')}</p>
        </form>
        {heading && <SampleButton className="mt-3 inline-flex min-h-11 items-center text-base font-bold text-white underline hover:text-brand-500" />}
      </div>

      <div className="border border-line bg-card p-4 sm:p-5">
        <p className="font-display text-lg font-bold text-white">{tr(profileOf(shown).label)}, {tr(city)}</p>
        <p className="text-sm text-body">{tr('A first draft on a plot of {a}. Drag it to turn it.', { a: area(design.plotW * design.plotD) })}</p>
        <Building3D design={design} label={false} />
        <dl className="mt-1 grid gap-3 border-t border-line pt-3 sm:grid-cols-3">
          {['Gaps to leave', 'Earthquakes', 'Wind to design for'].map((k, i) => <div key={k}><dt className="text-sm text-dim">{tr(k)}</dt><dd className="text-base font-medium text-white">{facts[i]}</dd></div>)}
        </dl>
        <p className="mt-3 text-sm text-dim">{design.bookId === 'in' ? tr('Local setbacks are not loaded for this city yet. National safety rules are.') : tr('From {b}.', { b: `${bookById(design.bookId).title}, ${bookById(design.bookId).year}` })}</p>
      </div>
    </section>
  );
}

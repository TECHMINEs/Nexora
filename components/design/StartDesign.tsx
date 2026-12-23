'use client';

import type { JSX } from 'react';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { LengthField, UnitSwitch } from './Controls';
import { UsePicker } from './UsePicker';
import { PlacePicker } from '@/components/assess/PlacePicker';
import type { Place } from '@/lib/buildings';
import { newDesign, type Design } from '@/lib/engines/design';
import { isUse, type BuildingUse } from '@/lib/engines/uses';
import { useTr } from '@/lib/i18n';
import { bookForPlace } from '@/lib/rules';
import { nearestTown, TOWNS } from '@/lib/towns';

const QUICK = ['Bengaluru', 'Chennai', 'Delhi', 'Kolkata', 'Pune', 'Ahmedabad', 'Lucknow', 'Kochi'];
const PLOT: Record<string, [number, number, number]> = { home: [12, 18, 9], shop: [12, 20, 12], office: [18, 25, 12], restaurant: [15, 20, 12], hotel: [25, 35, 15], warehouse: [30, 45, 12], factory: [30, 45, 12], hospital: [30, 40, 15], school: [40, 50, 12], hall: [35, 45, 15] };
export const townPlace = (name: string): Place | null => { const t = TOWNS.find((x) => x.name === name); return t ? { name: t.name, region: t.state, lat: t.lat, lon: t.lon } : null; };

/** What the code lists say about a place: rule book, earthquake zone and design wind. */
export function siteFacts(p: Place): Pick<Design, 'bookId' | 'zone' | 'zoneFrom' | 'wind'> {
  const near = nearestTown(p);
  return { bookId: bookForPlace(p).id, zone: near.town.zone, zoneFrom: near.km < 25 ? near.town.name : `${near.town.name}, ${Math.round(near.km)} km`, wind: near.town.wind };
}

export function StartDesign({ onStart, onCancel }: { onStart: (d: Design, p: Place) => void; onCancel?: () => void }): JSX.Element {
  const tr = useTr();
  const [place, setPlace] = useState<Place | null>(null);
  const [use, setUse] = useState<BuildingUse | null>(null);
  const [size, setSize] = useState<[number, number, number]>(PLOT.home);
  const pick = (u: BuildingUse) => { setUse(u); setSize(PLOT[u] ?? (u === 'apartments' ? [20, 30, 12] : PLOT.home)); };

  // The home page can hand over what the visitor already chose.
  useEffect(() => {
    const q = new URLSearchParams(window.location.hash.slice(1)), u = q.get('use'), c = q.get('city');
    if (isUse(u) && u !== 'flat') pick(u);
    if (c) setPlace(townPlace(c));
    if (u || c) window.history.replaceState(null, '', window.location.pathname);
  }, []);

  const book = place && bookForPlace(place);
  const step = 'border border-line bg-card p-5 sm:p-6';
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">{tr('Design a safer building')}</h1>
          <p className="mt-2 max-w-2xl text-base text-body">{tr('Tell us where and what. Nexora draws a first version that follows the rules it knows, and you change it from there.')}</p>
        </div>
        {onCancel && <button type="button" className="min-h-11 border border-stroke px-4 text-sm font-bold text-white hover:border-white" onClick={onCancel}>{tr('Cancel')}</button>}
      </div>

      <section className={step}>
        <h2 className="font-display text-xl font-bold text-white">{tr('Where is the plot?')}</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK.map((c) => <button key={c} type="button" aria-pressed={place?.name === c} onClick={() => setPlace(townPlace(c))} className={`min-h-11 border px-4 text-sm font-bold ${place?.name === c ? 'border-white bg-white text-black' : 'border-line bg-black text-white hover:border-white'}`}>{tr(c)}</button>)}
        </div>
        <div className="mt-4"><PlacePicker place={null} label="Or find any Indian town" onPick={setPlace} /></div>
        {place && book && (
          <div className="mt-4 border-l-2 border-brand-500 pl-4" aria-live="polite">
            <p className="font-display text-lg font-bold text-white">{place.name}{place.region && place.region !== place.name && <span className="text-dim">, {place.region}</span>}</p>
            <p className="text-base text-body">{book.id === 'in' ? tr('Local setbacks are not loaded for this place yet. National safety rules are, and you can type in your authority’s figures.') : tr('Rules loaded: {b}.', { b: `${book.title}, ${book.year}` })}</p>
          </div>
        )}
        <p className="mt-3 text-sm text-dim"><Link href="/rules" className="underline hover:text-white">{tr('See every place with rules loaded')}</Link></p>
      </section>

      <section className={step}>
        <h2 className="font-display text-xl font-bold text-white">{tr('What will you build?')}</h2>
        <div className="mt-4"><UsePicker value={use} onChange={pick} only={(u) => u !== 'flat'} /></div>
      </section>

      <section className={step}>
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-xl font-bold text-white">{tr('How big is the plot?')}</h2><UnitSwitch /></div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <LengthField label="Width, along the road" value={size[0]} min={3} max={500} onChange={(n) => setSize((s) => [n, s[1], s[2]])} />
          <LengthField label="Depth, away from the road" value={size[1]} min={3} max={500} onChange={(n) => setSize((s) => [s[0], n, s[2]])} />
          <LengthField label="Width of the road" value={size[2]} min={1} max={100} onChange={(n) => setSize((s) => [s[0], s[1], n])} />
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <button type="button" className="tm-btn tm-btn--solid" disabled={!place || !use} onClick={() => { if (place && use) onStart(newDesign({ use, ...siteFacts(place), plotW: size[0], plotD: size[1], road: size[2] }), place); }}>{tr('Draw my building')}</button>
        <p className="text-base text-body" aria-live="polite">{!place && !use ? tr('Choose a place and a kind of building first.') : !place ? tr('Choose a place first.') : !use ? tr('Choose a kind of building first.') : null}</p>
      </div>
    </div>
  );
}

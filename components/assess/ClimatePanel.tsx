'use client';

import type { JSX } from 'react';
import React, { useEffect, useRef, useState } from 'react';
import { PlacePicker } from './PlacePicker';
import { suggestLevels, summariseClimate } from '@/lib/engines/climate';
import { useBuilding, type Place } from '@/lib/buildings';
import { formatDay } from '@/lib/format';
import { useTr } from '@/lib/i18n';

type Levels = ReturnType<typeof suggestLevels>;
const LEVEL_NAME = { none: 'None', low: 'Low', medium: 'Medium', high: 'High' } as const;

/** Looks up 30 years of weather for the site's town and suggests flood and cyclone levels. */
export function ClimatePanel({ inUse, onUse, onPlace, auto = false }: {
  /** Where the levels go. By default they go straight into the building’s answers. */
  inUse?: Pick<Levels, 'flood'>; onUse?: (l: Levels) => void; onPlace?: (p: Place) => void;
  /** Fetch straight away when a town is already set. */
  auto?: boolean;
} = {}): JSX.Element {
  const tr = useTr();
  const { site, update, setInput } = useBuilding();
  const { place, climate, input } = site;
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  const ctl = useRef<AbortController | null>(null);
  useEffect(() => { setState('idle'); return () => ctl.current?.abort(); }, [site.id]);

  const load = async (p: Place) => {
    ctl.current?.abort();
    const c = new AbortController();
    ctl.current = c;
    setState('busy');
    try {
      const r = await fetch(`https://archive-api.open-meteo.com/v1/archive?latitude=${p.lat}&longitude=${p.lon}&start_date=1996-01-01&end_date=2025-12-31&daily=precipitation_sum,wind_gusts_10m_max&timezone=Asia%2FKolkata`, { signal: c.signal });
      if (!r.ok) throw new Error(String(r.status));
      const d = (await r.json()).daily;
      const summary = summariseClimate(d.time, d.precipitation_sum, d.wind_gusts_10m_max);
      if (!summary) throw new Error('empty');
      if (c.signal.aborted) return;
      update((f) => ({ ...f, climate: summary }));
      setState('idle');
    } catch {
      if (!c.signal.aborted) setState('failed');
    }
  };
  useEffect(() => { if (auto && place && !climate) void load(place); }, [site.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (p: Place) => { onPlace?.(p); update((f) => ({ ...f, place: p, climate: null })); void load(p); };

  const s = climate && suggestLevels(climate);
  const same = !!s && (inUse ? inUse.flood === s.flood : input.flood === s.flood && input.cyclone === s.cyclone);
  return (
    <div className="border border-line bg-black p-4 sm:col-span-2">
      {place && <p className="mb-3 font-display text-lg font-bold text-white">{place.name}{place.region && <span className="text-dim">, {place.region}</span>}</p>}
      <PlacePicker place={place} onPick={pick} />
      <div aria-live="polite">
        {!place && <p className="mt-3 text-sm text-dim">{tr('Find your town to see its worst rain and wind in 30 years, with suggested flood and cyclone levels.')}</p>}
        {state === 'busy' && <p className="mt-3 text-sm text-body">{tr('Reading 30 years of weather. This takes about ten seconds.')}</p>}
        {place && !climate && state !== 'busy' && (
          <p className="mt-3 text-sm text-body">{state === 'failed' && tr('The weather history didn’t load.')} <button type="button" className="min-h-11 font-bold text-brand-500 underline" onClick={() => void load(place)}>{tr(state === 'failed' ? 'Try again' : 'Load the weather history')}</button></p>
        )}
        {climate && s && (
          <>
            <dl className="mt-4 grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-sm text-body">
              <dt>{tr('Wettest day since 1996')}</dt><dd className="text-right text-white">{climate.wettest.mm.toFixed(0)} mm, {formatDay(climate.wettest.date)}</dd>
              <dt>{tr('Strongest gust since 1996')}</dt><dd className="text-right text-white">{climate.windiest.kmh.toFixed(0)} km/h, {formatDay(climate.windiest.date)}</dd>
              <dt>{tr('Days of heavy rain, 64.5 mm or more')}</dt><dd className="text-right text-white">{climate.heavyDays}</dd>
            </dl>
            <p className="mt-4 text-sm text-body">
              {tr(inUse ? 'Suggested flood level: {a}.' : 'Suggested: flood {a}, cyclone {b}.', { a: tr(LEVEL_NAME[s.flood]).toLowerCase(), b: tr(LEVEL_NAME[s.cyclone]).toLowerCase() })}{' '}
              {same ? tr('You are using these.') : <button type="button" className="min-h-11 font-bold text-brand-500 underline" onClick={() => (onUse ?? setInput)(s)}>{tr('Use these levels')}</button>}
            </p>
            <p className="mt-1 text-sm text-dim">{tr('Weather for the area, not your exact site. Choose a higher flood level if you are low-lying, near a river or on the coast.')}</p>
          </>
        )}
      </div>
    </div>
  );
}

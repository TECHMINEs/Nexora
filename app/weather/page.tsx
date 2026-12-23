'use client';

import type { JSX } from 'react';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { PlacePicker } from '@/components/assess/PlacePicker';
import { RAIN_CLASS, weatherLevel, WIND_CLASS } from '@/lib/engines/climate';
import { emergencyPlan } from '@/lib/engines/emergencyPlan';
import { useBuilding, type Place } from '@/lib/buildings';
import { useForecast, worstOf } from '@/lib/forecast';
import { useTr } from '@/lib/i18n';

const CITIES: Place[] = [
  { name: 'Kolkata', region: 'West Bengal', lat: 22.57, lon: 88.36 }, { name: 'Visakhapatnam', region: 'Andhra Pradesh', lat: 17.69, lon: 83.22 },
  { name: 'Chennai', region: 'Tamil Nadu', lat: 13.08, lon: 80.27 }, { name: 'Mumbai', region: 'Maharashtra', lat: 19.08, lon: 72.88 },
  { name: 'Bhubaneswar', region: 'Odisha', lat: 20.3, lon: 85.82 }, { name: 'Surat', region: 'Gujarat', lat: 21.17, lon: 72.83 },
];
const same = (a: Place | null, b: Place) => !!a && a.lat === b.lat && a.lon === b.lon;
const ADVICE = {
  Normal: 'No heavy rain or strong wind in the forecast. Good time to clear drains and test the generator.',
  Watch: 'Heavy rain or strong wind is possible. Work through the list below today.',
  Alert: 'Dangerous rain or wind is forecast. Do the list below now and follow official instructions.',
} as const;

export default function WeatherPage(): JSX.Element {
  const tr = useTr();
  const { ready, site, update } = useBuilding();
  const [place, setPlace] = useState<Place | null>(null);
  // Start with the site's own town once saved answers are loaded.
  useEffect(() => { if (ready) setPlace(site.place ?? CITIES[0]); }, [ready, site.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const { days, failed, retry } = useForecast(place);

  const worst = days && worstOf(days);
  const wet = !!days && days.some((d) => d.rain >= RAIN_CLASS.heavy);
  const windy = !!days && days.some((d) => d.wind >= WIND_CLASS.storm);
  const jobs = [...(wet ? (['flood'] as const) : []), ...(windy ? (['cyclone'] as const) : [])]
    .flatMap((h) => emergencyPlan(h, site.input).filter((t) => t.stage === 'before').map((t) => ({ ...t, h })));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">{tr('Weather watch')}</h1>
        <p className="mt-2 max-w-2xl text-base text-body">{tr('The next seven days for any town in India, checked for rain and wind that could stop a building.')}</p>
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <div aria-live="polite">
            {failed && <p className="border border-line bg-card p-5 text-base text-body">{tr('The forecast didn’t load.')} <button type="button" className="min-h-11 font-bold text-brand-500 underline" onClick={retry}>{tr('Try again')}</button></p>}
            {!failed && !days && <p className="border border-line bg-card p-5 text-base text-dim">{tr('Loading the forecast…')}</p>}
            {worst && place && (
              <section className={`border bg-card p-5 ${worst === 'Normal' ? 'border-line' : 'border-brand-500'}`}>
                <h2 className="font-display text-2xl font-bold text-white">{place.name}: {tr(worst)}</h2>
                <p className="mt-1 max-w-2xl text-base text-body">{tr(ADVICE[worst])}</p>
                {jobs.length > 0 && (
                  <ul className="mt-4 border-t border-line pt-2">
                    {jobs.map((t) => (
                      <li key={t.id}>
                        <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2 text-base text-body">
                          <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-brand-500" checked={site.planDone.includes(t.id)}
                            onChange={(e) => update((f) => ({ ...f, planDone: e.target.checked ? [...f.planDone, t.id] : f.planDone.filter((x) => x !== t.id) }))} />
                          <span className={site.planDone.includes(t.id) ? 'line-through opacity-60' : ''}>{tr(t.text)}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
                <Link href={windy ? '/plan#cyclone' : '/plan#flood'} className="mt-3 inline-flex min-h-11 items-center font-bold text-brand-500 underline">{tr('Open the emergency plan')}</Link>
              </section>
            )}
          </div>
          {days && (
            <ul className="divide-y divide-line border border-line bg-card">
              {days.map((d) => {
                const l = weatherLevel(d.rain, d.wind);
                return (
                  <li key={d.date} className="grid grid-cols-2 items-center gap-x-6 gap-y-2 p-4 sm:grid-cols-[7rem_1fr_1fr_5rem]">
                    <span className="font-medium text-white">{new Date(`${d.date}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                    {([['Rain', d.rain, RAIN_CLASS.veryHeavy, 'mm'], ['Gusts', d.wind, WIND_CLASS.severe, 'km/h']] as const).map(([label, v, max, unit]) => (
                      <span key={label} className="order-last col-span-2 sm:order-none sm:col-span-1">
                        <span className="text-sm text-body">{tr(label)} {v.toFixed(0)} {unit}</span>
                        <span className="mt-1 block h-2 bg-panel-2" aria-hidden><span className={`block h-full ${v >= (label === 'Rain' ? RAIN_CLASS.heavy : WIND_CLASS.storm) ? 'bg-brand-500' : 'bg-white'}`} style={{ width: `${Math.min(100, (v / max) * 100)}%` }} /></span>
                      </span>
                    ))}
                    <span className={`text-right text-sm font-bold ${l === 'Normal' ? 'text-dim' : 'text-brand-500'}`}>{tr(l)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <section className="border border-line bg-card p-5">
          <h2 className="font-display text-lg font-bold text-white">{tr('Choose a town')}</h2>
          {site.place && !same(place, site.place) && <button type="button" className="mt-2 min-h-11 font-bold text-brand-500 underline" onClick={() => setPlace(site.place)}>{tr('Back to my town, {t}', { t: site.place.name })}</button>}
          <div className="mt-3"><PlacePicker place={place} onPick={setPlace} /></div>
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={tr('Common cities')}>
            {CITIES.map((c) => (
              <button key={c.name} type="button" aria-pressed={same(place, c)} onClick={() => setPlace(c)}
                className={`min-h-11 border px-3 text-sm font-bold ${same(place, c) ? 'border-brand-500 bg-brand-500 text-black' : 'border-line bg-black text-white hover:border-white'}`}>{c.name}</button>
            ))}
          </div>
          {place && !same(site.place, place) && (
            <button type="button" className="mt-4 min-h-11 w-full border border-stroke px-4 text-sm font-bold text-white hover:border-white" onClick={() => update((f) => ({ ...f, place, climate: null }))}>{tr('Make {t} my town', { t: place.name })}</button>
          )}
        </section>
      </div>
      <p className="text-sm text-dim">
        {tr('Watch starts at {a} mm of rain in a day (the weather department’s “heavy rain”) or {b} km/h gusts. Alert starts at {c} mm or {d} km/h.', { a: RAIN_CLASS.heavy, b: WIND_CLASS.storm, c: RAIN_CLASS.veryHeavy, d: WIND_CLASS.severe })}{' '}
        {tr('Not an official warning.')} <a className="underline" href="https://mausam.imd.gov.in/">{tr('See India Meteorological Department warnings')}</a>. {tr('Forecast by')} <a className="underline" href="https://open-meteo.com/">Open-Meteo</a>.
      </p>
    </div>
  );
}

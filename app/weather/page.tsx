'use client';

import React, { useEffect, useState } from 'react';
import { thresholds } from '@/data';

const CITIES = [
  ['Kolkata', 22.57, 88.36], ['Visakhapatnam', 17.69, 83.22], ['Chennai', 13.08, 80.27], ['Mumbai', 19.08, 72.88],
  ['Surat', 21.17, 72.83], ['Bhubaneswar', 20.3, 85.82], ['Kochi', 9.93, 76.27], ['Delhi', 28.61, 77.21], ['Guwahati', 26.14, 91.74], ['Bengaluru', 12.97, 77.59],
] as const;
const limit = (signal: string) => thresholds.find((x) => x.signal === signal)!;
const RAIN = limit('rain24hMm');
const WIND = limit('windKmh');

interface Day { date: string; rain: number; wind: number }

function level(rain: number, wind: number): 'Normal' | 'Watch' | 'Alert' {
  if (rain >= RAIN.alertAt || wind >= WIND.alertAt) return 'Alert';
  return rain >= RAIN.watchAt || wind >= WIND.watchAt ? 'Watch' : 'Normal';
}
const ADVICE = {
  Normal: 'No heavy rain or strong wind in the forecast. Good time to clear drains and test the generator.',
  Watch: 'Inspect pumps and panels, check generator fuel, and move stock off the floor.',
  Alert: 'Secure the roof and yard, brief your shift, and prepare a controlled shutdown. Follow official instructions.',
};

export default function WeatherPage(): JSX.Element {
  const [city, setCity] = useState(0);
  const [days, setDays] = useState<Day[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ctl = new AbortController();
    const [, lat, lon] = CITIES[city];
    setDays(null);
    setFailed(false);
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=precipitation_sum,wind_gusts_10m_max&forecast_days=7&timezone=Asia%2FKolkata`, { signal: ctl.signal })
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((d) => setDays(d.daily.time.map((date: string, i: number) => ({ date, rain: d.daily.precipitation_sum[i] ?? 0, wind: d.daily.wind_gusts_10m_max[i] ?? 0 }))))
      .catch(() => { if (!ctl.signal.aborted) setFailed(true); });
    return () => ctl.abort();
  }, [city, attempt]);

  const worst = days ? level(Math.max(...days.map((d) => d.rain)), Math.max(...days.map((d) => d.wind))) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">Live weather watch</h1>
        <p className="mt-2 max-w-2xl text-base text-body">This week&apos;s real forecast, checked against Nexora&apos;s rain and wind limits.</p>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a city">
        {CITIES.map(([name], i) => (
          <button key={name} type="button" aria-pressed={city === i} onClick={() => setCity(i)}
            className={`min-h-11 border px-4 text-sm font-bold ${city === i ? 'border-brand-500 bg-brand-500 text-black' : 'border-line bg-black text-white hover:border-white'}`}>{name}</button>
        ))}
      </div>
      <div aria-live="polite">
        {failed && <p className="text-base text-body">The forecast didn&apos;t load. <button type="button" className="font-bold text-brand-500 underline" onClick={() => setAttempt((n) => n + 1)}>Try again</button></p>}
        {!failed && !days && <p className="text-base text-dim">Loading the forecast…</p>}
        {worst && (
          <section className={`border bg-card p-5 ${worst === 'Normal' ? 'border-line' : 'border-brand-500'}`}>
            <h2 className="font-display text-2xl font-bold text-white">{CITIES[city][0]}: {worst}</h2>
            <p className="mt-1 max-w-2xl text-base text-body">{ADVICE[worst]}</p>
          </section>
        )}
      </div>
      {days && (
        <ul className="divide-y divide-line border border-line bg-card">
          {days.map((d) => (
            <li key={d.date} className="grid grid-cols-2 items-center gap-x-6 gap-y-2 p-4 sm:grid-cols-[8rem_1fr_1fr_5rem]">
              <span className="font-medium text-white">{new Date(`${d.date}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
              {([['Rain', d.rain, RAIN.alertAt, 'mm'], ['Gusts', d.wind, WIND.alertAt, 'km/h']] as const).map(([label, v, max, unit]) => (
                <span key={label} className="order-last col-span-2 sm:order-none sm:col-span-1">
                  <span className="text-sm text-body">{label} {v.toFixed(0)} {unit}</span>
                  <span className="mt-1 block h-2 bg-panel-2" aria-hidden><span className="block h-full bg-brand-500" style={{ width: `${Math.min(100, (v / max) * 100)}%` }} /></span>
                </span>
              ))}
              <span className="text-right text-sm font-bold text-white">{level(d.rain, d.wind)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm text-dim">A full bar means alert level: {RAIN.alertAt} mm of rain in a day, or {WIND.alertAt} km/h gusts. Not an official warning; follow IMD. Forecast by <a className="underline" href="https://open-meteo.com/">Open-Meteo</a>.</p>
    </div>
  );
}

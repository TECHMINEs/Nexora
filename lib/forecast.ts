'use client';

import { useCallback, useEffect, useState } from 'react';
import { weatherLevel, type WeatherLevel } from './engines/climate';
import type { Place } from './buildings';

export interface ForecastDay { date: string; rain: number; wind: number }

export const worstOf = (days: ForecastDay[]): WeatherLevel => {
  const all = days.map((d) => weatherLevel(d.rain, d.wind));
  return all.includes('Alert') ? 'Alert' : all.includes('Watch') ? 'Watch' : 'Normal';
};

/** Seven-day forecast for a town. Only its coordinates are sent. */
export function useForecast(place: Place | null): { days: ForecastDay[] | null; failed: boolean; retry: () => void } {
  const [days, setDays] = useState<ForecastDay[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const lat = place?.lat, lon = place?.lon;

  useEffect(() => {
    setDays(null);
    setFailed(false);
    if (lat === undefined || lon === undefined) return;
    const ctl = new AbortController();
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=precipitation_sum,wind_gusts_10m_max&forecast_days=7&timezone=Asia%2FKolkata`, { signal: ctl.signal })
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((d) => setDays(d.daily.time.map((date: string, i: number) => ({ date, rain: d.daily.precipitation_sum[i] ?? 0, wind: d.daily.wind_gusts_10m_max[i] ?? 0 }))))
      .catch(() => { if (!ctl.signal.aborted) setFailed(true); });
    return () => ctl.abort();
  }, [lat, lon, attempt]);

  return { days, failed, retry: useCallback(() => setAttempt((n) => n + 1), []) };
}

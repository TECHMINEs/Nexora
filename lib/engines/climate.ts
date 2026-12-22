// Turns 30 years of daily rain and wind into a suggested hazard level. Pure; the page does the fetching.
import type { ExposureLevel } from './assessment';

/** India Meteorological Department 24-hour rainfall classes, in mm. */
export const RAIN_CLASS = { heavy: 64.5, veryHeavy: 115.6, extreme: 204.5 } as const;
/** IMD storm classes by wind speed, in km/h: cyclonic storm, severe, very severe. */
export const WIND_CLASS = { storm: 62, severe: 88, verySevere: 118 } as const;

export interface ClimateSummary {
  from: string; to: string; heavyDays: number; veryHeavyDays: number;
  wettest: { date: string; mm: number }; windiest: { date: string; kmh: number };
}
export type WeatherLevel = 'Normal' | 'Watch' | 'Alert';

export function summariseClimate(dates: string[], rain: (number | null)[], gust: (number | null)[]): ClimateSummary | null {
  if (dates.length === 0) return null;
  const top = (v: (number | null)[]) => v.reduce<number>((best, x, i) => ((x ?? -1) > (v[best] ?? -1) ? i : best), 0);
  const r = top(rain), g = top(gust);
  return {
    from: dates[0], to: dates[dates.length - 1],
    heavyDays: rain.filter((x) => (x ?? 0) >= RAIN_CLASS.heavy).length,
    veryHeavyDays: rain.filter((x) => (x ?? 0) >= RAIN_CLASS.veryHeavy).length,
    wettest: { date: dates[r], mm: rain[r] ?? 0 }, windiest: { date: dates[g], kmh: gust[g] ?? 0 },
  };
}

/** A starting point only: it knows the town's weather, not the site's height, drains or distance from a river. */
export function suggestLevels(c: ClimateSummary): { flood: ExposureLevel; cyclone: ExposureLevel } {
  const flood = c.wettest.mm >= RAIN_CLASS.extreme || c.veryHeavyDays >= 10 ? 'high' : c.veryHeavyDays > 0 ? 'medium' : 'low';
  const w = c.windiest.kmh;
  const cyclone = w >= WIND_CLASS.verySevere ? 'high' : w >= WIND_CLASS.severe ? 'medium' : w >= WIND_CLASS.storm ? 'low' : 'none';
  return { flood, cyclone };
}

export function weatherLevel(rain: number, gust: number): WeatherLevel {
  if (rain >= RAIN_CLASS.veryHeavy || gust >= WIND_CLASS.severe) return 'Alert';
  return rain >= RAIN_CLASS.heavy || gust >= WIND_CLASS.storm ? 'Watch' : 'Normal';
}

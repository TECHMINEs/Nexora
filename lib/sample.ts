// A finished example, so a first-time visitor can see every page filled in with one click.
// The figures are made up. The place, its rules and its weather history are real.
import type { BuildingRecord } from './buildings';
import { newAction } from './engines/actions';
import { BLANK_INPUT } from './engines/assessment';
import { fixAll, newDesign, restack, toInput } from './engines/design';

export const SAMPLE_ID = 'example-home';

const day = (from: Date, plus: number) => { const d = new Date(from); d.setDate(d.getDate() + plus); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function sampleBuilding(now = new Date()): BuildingRecord {
  const first = newDesign({ use: 'house', bookId: 'tn', zone: 'III', zoneFrom: 'Chennai', wind: 50, plotW: 12, plotD: 18, road: 9 });
  const design = restack(fixAll({ ...first, floodDepth: 0.6, floodLevel: 'high', backupHours: 4, rate: 22000 }));
  const input = toInput(design, {
    ...BLANK_INPUT, name: 'Example: family home in Chennai', use: 'house', revenuePerDay: 0.02, marginPct: 100, power: 'medium',
    insuredBuilding: 40, insuredStock: 4, deductible: 0.05, stfiCovered: true, safety: ['wiring', 'ways'],
  });
  const act = (id: string, title: string, fixId: string | null, owner: string, due: number, cost: number, status: 'todo' | 'doing' | 'done') =>
    ({ ...newAction(`ex-${id}`, title, fixId), owner, due: day(now, due), cost, status, doneOn: status === 'done' ? day(now, due) : '' });
  return {
    id: SAMPLE_ID, isExample: false, input,
    place: { name: 'Chennai', region: 'Tamil Nadu', lat: 13.08, lon: 80.27 },
    climate: { from: '1996-01-01', to: '2025-12-31', heavyDays: 37, veryHeavyDays: 12, wettest: { date: '2023-12-04', mm: 255.8 }, windiest: { date: '2016-12-12', kmh: 114.8 } },
    actions: [
      act('land', 'Check the land title and what the plot may be used for', null, 'Owner', -12, 0.1, 'done'),
      act('soil', 'Get a soil test', null, 'Structural engineer', 6, 0.25, 'doing'),
      act('quake', 'Add earthquake cover', 'quakecover', 'Owner', 14, 0.05, 'todo'),
      act('permit', 'Apply for building permission', null, 'Architect', 30, 0, 'todo'),
    ],
    planDone: [], contacts: ['', '', '', ''], design,
  };
}

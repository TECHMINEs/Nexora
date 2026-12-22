// Building rules that Nexora has loaded, one book per state or city. Every figure was read from the document
// named in `source` on the date in CHECKED, and carries the clause it came from. Where a rule was not read,
// the function returns null and the designer says "ask your authority" instead of guessing.
import { isHome, type BuildingUse } from './engines/uses';

export const CHECKED = '2026-12-22';
/** After this many days the site warns that the rules may have moved on. */
export const STALE_DAYS = 365;

export interface Setbacks { front: number; rear: number; side1: number; side2: number }
export interface Found<T> { value: T; clause: string; note?: string }
export interface RuleQuery {
  use: BuildingUse; plotW: number; plotD: number; road: number; floors: number; units: number;
  /** Ground to roof, with any parking floor under the building. */
  height: number; stilt: boolean;
  /** One floor, and all floors that count towards the floor area ratio. */
  footprint: number; floorArea: number;
}
/** Smallest sizes inside the building, in metres and square metres. Null means the book sets no minimum. */
export interface PartRules {
  room: [area: number, width: number] | null; room2: [number, number] | null; kitchen: [number, number] | null; bath: [number, number];
  ceiling: (use: BuildingUse) => number; plinth: number; parapet: number;
  stair: (q: RuleQuery) => number; travel: (use: BuildingUse) => number; clause: string; travelClause: string;
}
export interface RuleBook {
  id: string; state: string; title: string; year: string; cities: string[];
  source: { label: string; url: string };
  /** official: read in the government's own file. quoted: quoted in a court judgment. reproduced: another site's copy. */
  standing: 'official' | 'quoted' | 'reproduced' | 'baseline';
  has: string; missing: string;
  setbacks: (q: RuleQuery) => Found<Setbacks> | null;
  far: (q: RuleQuery) => Found<number> | null;
  farMax: (q: RuleQuery) => Found<number> | null;
  coverage: (q: RuleQuery) => Found<number> | null;
  /** Set when the book gives no percentage because the gaps alone decide it. */
  coverageNote?: string;
  maxHeight: (q: RuleQuery) => Found<number> | null;
  minRoad: (q: RuleQuery) => Found<number> | null;
  highRise: Found<number>;
  rainwater: Found<number> | null;
  parts: PartRules;
}

const area = (q: RuleQuery) => q.plotW * q.plotD;
const set = (front: number, rear: number, side1: number, side2: number): Setbacks => ({ front, rear, side1, side2 });
/** Value of the first row whose limit is above x (rows read "less than limit"). */
const under = <T,>(x: number, rows: [number, T][]): T => rows.find(([limit]) => x < limit)![1];
/** Value of the first row whose limit is x or more (rows read "up to and including limit"). */
const upto = <T,>(x: number, rows: [number, T][]): T => rows.find(([limit]) => x <= limit)![1];
const INF = Infinity;

const PLOTTED = ['house', 'flat'] as BuildingUse[];
const COMMERCE = ['shop', 'office', 'restaurant', 'hotel'] as BuildingUse[];
const INDUSTRY = ['warehouse', 'factory'] as BuildingUse[];
const none = () => null;

// National baseline: National Building Code 2016 sizes as Uttar Pradesh restates them in its 2025 bye-laws.
const NATIONAL: PartRules = {
  room: [9.5, 2.4], room2: [7.5, 2.1], kitchen: [5, 1.8], bath: [2.8, 1.2],
  ceiling: (u) => (isHome(u) ? 2.75 : 3), plinth: 0.3, parapet: 1,
  stair: ({ use, height }) => (use === 'house' ? 1 : use === 'flat' || use === 'apartments' ? (height > 15 ? 1.5 : 1.25) : use === 'hospital' || use === 'hall' ? 2 : 1.5),
  travel: (u) => (isHome(u) || u === 'school' || u === 'hospital' ? 22.5 : 30),
  clause: 'National Building Code 2016 sizes, as restated in Uttar Pradesh bye-laws 2025, 3.3.1',
  travelClause: 'National practice, as written in Maharashtra UDCPR 9.28.4 and Tamil Nadu rule 53(4)',
};

const UP: RuleBook = {
  id: 'up', state: 'Uttar Pradesh', title: 'Model Building Construction and Development Byelaws', year: '2025',
  cities: ['Lucknow', 'Kanpur', 'Varanasi', 'Agra', 'Prayagraj', 'Ghaziabad', 'Meerut', 'Bareilly', 'Gorakhpur', 'Aligarh', 'Moradabad', 'Jhansi'],
  source: { label: 'Invest UP, Government of Uttar Pradesh', url: 'https://invest.up.gov.in/wp-content/uploads/2026/08/Model_Building_Byla_250826.pdf' }, standing: 'official',
  has: 'Setbacks for homes, commercial, health, education, halls and industry, base floor area ratio, minimum road, room and stair sizes.',
  missing: 'Noida, Greater Noida and the Yamuna authority have their own rules. Amendments after the published file are not included.',
  setbacks: (q) => {
    const a = area(q), { use: u, height: h } = q;
    const homeTop = a < 300 ? 15 : 17.5;
    if (PLOTTED.includes(u) && h <= homeTop) return { clause: 'UP 2025, 3.2.4.1', value: under(a, [[150, set(1, 0, 0, 0)], [300, set(3, 1.5, 0, 0)], [500, set(3, 3, 0, 0)], [1200, set(4.5, 4.5, 1.5, 0)], [INF, set(6, 6, 1.5, 1.5)]]) };
    if (h >= 15) {
      const n = under(h, [[17.5, 5], [21, 6], [27, 7], [33, 8], [39, 9], [45, 10], [51, 11], [INF, 12]]);
      return { clause: 'UP 2025, 3.2.4.9', value: set(h >= 51 ? 15 : n, n, n, n) };
    }
    if (u === 'apartments') return { clause: 'UP 2025, 3.2.4.2', value: set(5, 5, 5, 5) };
    if (COMMERCE.includes(u)) return { clause: 'UP 2025, 3.2.4.3', value: under(a, [[100, set(1.5, 0, 0, 0)], [300, set(3, 0, 0, 0)], [1000, set(4.5, 3, 1.5, 1.5)], [3000, set(6, 3, 3, 3)], [INF, set(12, 6, 6, 6)]]), note: 'With 500 m² or less on the ground floor, rear and side gaps can be waived if light and air are assured.' };
    if (u === 'hospital') return a < 100 ? null : { clause: 'UP 2025, 3.2.4.5', value: under(a, [[300, set(3, 1.5, 0, 0)], [1000, set(4.5, 3, 3, 0)], [2000, set(6, 3, 3, 3)], [4000, set(7.5, 4.5, 4.5, 4.5)], [INF, set(9, 6, 6, 6)]]) };
    if (u === 'school') return { clause: 'UP 2025, 3.2.4.6', value: under(a, [[1000, set(6, 3, 3, 0)], [2000, set(6, 3, 3, 3)], [4000, set(9, 3, 3, 3)], [30000, set(9, 4.5, 3, 3)], [INF, set(15, 6, 6, 6)]]) };
    if (u === 'hall') return a < 1000 ? null : { clause: 'UP 2025, 3.2.4.7', value: under(a, [[3000, set(12, 4.5, 4.5, 3)], [INF, set(12, 5, 5, 5)]]) };
    return { clause: 'UP 2025, 3.2.4.8', value: under(a, [[150, set(2, 0, 0, 0)], [300, set(2, 1, 0, 0)], [500, set(3, 2, 0, 0)], [1000, set(3, 2.5, 1.5, 0)], [2000, set(4.5, 3, 3, 0)], [6000, set(6, 4.5, 4.5, 4.5)], [INF, set(7.5, 6, 4.5, 4.5)]]) };
  },
  far: (q) => {
    const a = area(q), { use: u, road: w } = q;
    if (PLOTTED.includes(u)) {
      // Counted in slices, each at its own ratio, as the bye-law's worked example does.
      let left = a, from = 0, total = 0;
      for (const [to, ratio] of [[150, 2], [300, 1.8], [500, 1.75], [1200, 1.5], [INF, 1.25]] as const) { const part = Math.min(left, to - from); total += part * ratio; left -= part; from = to; if (left <= 0) break; }
      return { clause: 'UP 2025, 3.2.2.1', value: total / a };
    }
    if (u === 'apartments') return { clause: 'UP 2025, 3.2.2.2', value: 1.5, note: 'Built-up area. In a new, non-built-up area the base is 2.5.' };
    if (u === 'hotel') return { clause: 'UP 2025, 3.2.2.3', value: 2, note: 'Built-up area.' };
    if (COMMERCE.includes(u)) return { clause: 'UP 2025, 3.2.2.3', value: 1.5, note: 'Built-up area. In a new, non-built-up area the base is 1.75.' };
    if (u === 'school') return { clause: 'UP 2025, 3.2.2.5', value: 1, note: 'Built-up area.' };
    if (u === 'hall') return w < 12 ? null : { clause: 'UP 2025, 3.2.2.6', value: 2, note: 'Built-up area.' };
    if (INDUSTRY.includes(u)) return { clause: 'UP 2025, 3.2.2.7', value: w < 12 ? 2 : 2.5 };
    return null;
  },
  farMax: (q) => (PLOTTED.includes(q.use) ? { clause: 'UP 2025, 3.2.2.1', value: area(q) < 150 ? 2.25 : 2.5, note: 'Extra floor area above the base has to be bought.' } : null),
  coverage: none, coverageNote: 'UP 2025, 3.2.2',
  maxHeight: (q) => (PLOTTED.includes(q.use) ? { clause: 'UP 2025, 3.2.4.1', value: area(q) < 300 ? 15 : 17.5, note: area(q) < 300 ? 'Three floors with a parking floor below.' : 'Four floors with a parking floor below.' } : null),
  minRoad: (q) => {
    const a = area(q), u = q.use;
    if (PLOTTED.includes(u)) return { clause: 'UP 2025, 3.2.1', value: 4, note: 'Built-up area. New layouts need 7.5 to 9 m.' };
    if (u === 'apartments' || u === 'school') return { clause: 'UP 2025, 3.2.1', value: 9 };
    if (u === 'shop' || u === 'restaurant') return { clause: 'UP 2025, 3.2.1', value: a < 100 ? 6 : a < 3000 ? 12 : 18 };
    return { clause: 'UP 2025, 3.2.1', value: u === 'factory' ? 9 : 12 };
  },
  highRise: { clause: 'UP 2025, 10.1.3', value: 15 },
  rainwater: { clause: 'UP 2025, 13.1.2', value: 300 },
  parts: { ...NATIONAL, clause: 'UP 2025, 3.3.1' },
};

const mhSpecial = (q: RuleQuery) => q.height > 24 || (!isHome(q.use) && q.footprint >= 500);
const MH: RuleBook = {
  id: 'mh', state: 'Maharashtra', title: 'Unified Development Control and Promotion Regulations', year: '2020',
  cities: ['Pune', 'Nagpur', 'Nashik', 'Thane', 'Chhatrapati Sambhajinagar', 'Solapur', 'Kolhapur', 'Kalyan', 'Amravati'],
  source: { label: 'UDCPR 2020, Government of Maharashtra (copy hosted by GRIHA)', url: 'https://www.grihaindia.org/sites/default/files/pdf/Griha-incentives/udcpr-sanctioned.pdf' }, standing: 'official',
  has: 'Margins outside congested areas, basic and highest floor space index by road width, stair and exit rules, lifts, rainwater.',
  missing: 'Mumbai city, MIDC and NAINA areas follow other rules. Old, congested town centres have smaller margins. Amendments after December 2020 are not included.',
  setbacks: (q) => {
    const { use: u, road: w, height } = q;
    const h = height - (q.stilt ? Math.min(6, STILT) : 0);
    if (mhSpecial(q)) return { clause: 'UDCPR 6.2.2, Table 6-E', value: u === 'hall' ? set(12, 6, 6, 6) : set(6, Math.max(6, Math.min(12, h / 5)), Math.max(6, Math.min(12, h / 5)), Math.max(6, Math.min(12, h / 5))), note: 'A special building: over 24 m, or 500 m² or more on a floor.' };
    if (u === 'school') return { clause: 'UDCPR 6.2.2, Table 6-E', value: set(3, Math.max(3, h / 5), Math.max(3, h / 5), Math.max(3, h / 5)) };
    const [front, side, top] = w >= 30 ? [6, 3, 15] : w >= 18 ? [4.5, 2, 10] : [3, 1.5, 10];
    // Above the height the table covers, side and rear gaps are a fifth of the height.
    const need = h > top ? Math.max(side, Math.min(12, h / 5)) : side;
    const wide = isHome(u) ? need : Math.max(3, need);
    return { clause: `UDCPR 6.2.1, Table 6-D${h > top ? ' and 6.2.3' : ''}`, value: set(front, need, wide, wide), note: 'Outside congested areas.' };
  },
  far: () => ({ clause: 'UDCPR 6.3, Table 6-G', value: 1.1, note: 'Basic index. More can be bought on roads of 9 m and wider.' }),
  farMax: ({ road: w }) => ({ clause: 'UDCPR 6.3, Table 6-G', value: under(w, [[9, 1.1], [12, 2], [15, 2.25], [24, 2.5], [30, 2.75], [INF, 3]]), note: 'Municipal corporations, with premium and transferred rights.' }),
  coverage: none,
  maxHeight: ({ road: w }) => (w < 12 ? { clause: 'UDCPR 6.10(ii)', value: 24 } : null),
  minRoad: (q) => (q.height > 24 ? { clause: 'UDCPR 6.10(ii)', value: 12 } : q.use === 'hospital' || q.use === 'school' || q.use === 'hall' ? { clause: 'UDCPR 6.2.2, Table 6-E', value: 9 } : null),
  highRise: { clause: 'UDCPR 1.3', value: 24 },
  rainwater: { clause: 'UDCPR 13.3', value: 500 },
  parts: {
    room: null, room2: null, kitchen: null, bath: [1.5, 1], ceiling: (u) => (isHome(u) ? 2.75 : 3), plinth: 0.3, parapet: 1,
    stair: ({ use: u, height: h }) => (u === 'house' ? 0.75 : u === 'flat' || u === 'apartments' ? (h <= 15 ? 1 : h <= 24 ? 1.2 : 1.5) : u === 'hall' || u === 'school' || u === 'hospital' ? 2 : 1.5),
    travel: (u) => (isHome(u) || u === 'school' || u === 'hospital' ? 22.5 : 30), clause: 'UDCPR 9.1 to 9.28', travelClause: 'UDCPR 9.28.4, Table 9-D',
  },
};

const tnFront = (w: number) => (w <= 9 ? 1.5 : w <= 18 ? 3 : w <= 30.5 ? 4.5 : 6);
/** Small homes and shops that owners may certify themselves, on the terms of 3 December 2026. */
const tnSelf = (q: RuleQuery) => area(q) <= 232.26 && q.road >= 3 && ((isHome(q.use) && q.floorArea <= 464.5 && q.units <= 6 && q.height <= 14) || ((q.use === 'shop' || q.use === 'office') && area(q) <= 185.8 && q.floorArea <= 139.4 && q.height <= 7));
const TN: RuleBook = {
  id: 'tn', state: 'Tamil Nadu', title: 'Combined Development and Building Rules', year: '2019, with the 3 December 2026 change',
  cities: ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem', 'Tirunelveli', 'Vellore', 'Erode'],
  source: { label: 'TNCDBR 2019, Tamil Nadu Government Gazette', url: 'https://ccmc.gov.in/img/upload/TNCDBR_Rules,_2019.pdf' }, standing: 'official',
  has: 'Setbacks, floor space index and height for buildings that are not high-rise, self-certified small buildings, rooms, stairs and exits.',
  missing: 'High-rise tables and changes between 2020 and November 2026 are not included. News reports say the non-high-rise limit has since been raised from 18.3 to 19.5 m.',
  setbacks: (q) => {
    const { use: u, road: w, height: h, plotW } = q;
    if (h > 18.3) return null;
    if (tnSelf(q)) {
      const side = h <= 10 ? 1 : 1.2;
      return { clause: 'G.O. Ms. 219 of 2026, Annexure XXVI', value: set(1.5, h <= 7 ? 0 : 1, side, plotW > 9 ? side : 0), note: 'Small enough for you to certify it yourself.' };
    }
    if (INDUSTRY.includes(u)) return { clause: 'TNCDBR 36', value: set(tnFront(w), 2, 3, 3), note: 'Green and orange category industry.' };
    if (u === 'hotel' || u === 'hall' || u === 'hospital') return { clause: 'TNCDBR 35, Explanation 2(vii)', value: set(6, 6, 6, 6) };
    if (h <= 12 && q.units <= 16 && (isHome(u) || q.floorArea <= 300)) {
      const side = h <= 7 ? 1 : plotW <= 6 ? 1 : 1.5;
      return { clause: 'TNCDBR 35(1)(a)', value: set(tnFront(w), h <= 7 ? 0 : 1.5, side, plotW > 9 ? side : 0) };
    }
    const n = upto(h, [[7, 1], [12, 1.5], [16, 2.5], [INF, 3]]);
    return { clause: 'TNCDBR 35(1)(b)', value: set(Math.max(3, tnFront(w)), n, n, n) };
  },
  far: ({ use: u }) => ({ clause: INDUSTRY.includes(u) ? 'TNCDBR 36' : 'TNCDBR 35(1)', value: INDUSTRY.includes(u) ? 1.5 : 2 }),
  farMax: none, coverage: none,
  maxHeight: (q) => (q.road < 6 && !tnSelf(q) ? { clause: 'TNCDBR 35(1)(a)', value: 9 } : q.road < 9 ? { clause: 'TNCDBR 35(1)(a)', value: tnSelf(q) ? 14 : 12 } : { clause: 'TNCDBR 35(1)(b)', value: 18.3, note: 'Above this the high-rise rules apply.' }),
  minRoad: (q) => ({ clause: tnSelf(q) ? 'G.O. Ms. 219 of 2026' : 'TNCDBR 35', value: INDUSTRY.includes(q.use) ? 7 : q.use === 'hall' ? 15 : q.height > 12 || q.units > 16 || (!isHome(q.use) && q.floorArea > 300) ? 9 : isHome(q.use) || tnSelf(q) ? 3 : 6 }),
  highRise: { clause: 'TNCDBR 35', value: 18.3 },
  rainwater: { clause: 'TNCDBR 63 and Annexure XXII', value: 0 },
  parts: {
    room: [7.5, 2.4], room2: [7.5, 2.4], kitchen: [5, 1.8], bath: [2.4, 1.2], ceiling: () => 2.75, plinth: 0.3, parapet: 1,
    stair: ({ use: u }) => (u === 'house' ? 0.75 : isHome(u) ? 0.9 : u === 'hall' || u === 'school' ? 2 : 1.5),
    travel: (u) => (isHome(u) || u === 'school' || u === 'hospital' ? 22.5 : 30), clause: 'TNCDBR 52', travelClause: 'TNCDBR 53(4)',
  },
};

const GJ: RuleBook = {
  id: 'gj', state: 'Gujarat', title: 'Comprehensive General Development Control Regulations', year: '2017',
  cities: ['Ahmedabad', 'Surat', 'Vadodara'],
  source: { label: 'CGDCR 2017 Part II, Urban Development Department (AUDA)', url: 'https://www.auda.org.in/uploads/Assets/rdp/test02142019031627184.pdf' }, standing: 'official',
  has: 'Road-side, rear and side margins, base floor space index in residential zone 1, and height by road width.',
  missing: 'Gandhinagar and Rajkot have some tables of their own. Amendments after 2017 are not included. Room sizes use the national baseline.',
  setbacks: (q) => {
    const a = area(q), { use: u, road: w, height: h } = q;
    const front = q.use === 'hall' ? 12 : w <= 9 ? 2.5 : w <= 15 ? 3 : w < 18 ? 4.5 : w < 30 ? 6 : w < 45 ? 7.5 : 9;
    const f = (rear: number, s1: number, s2: number, note?: string): Found<Setbacks> => ({ clause: 'CGDCR 6.7, Tables 6.24 and 6.26', value: set(front, rear, s1, s2), note });
    if (PLOTTED.includes(u)) return a <= 25 ? f(0, 0, 0) : a <= 80 ? f(1, 0, 0, 'The 1 m can be at the rear or on one side.') : a <= 150 ? f(1.5, 0, 0, 'The 1.5 m can be at the rear or on one side.') : a <= 300 ? f(2, 1.5, 0) : a <= 500 ? f(3, 2, 2) : f(3, 3, 3);
    if (INDUSTRY.includes(u)) { const n = a <= 500 ? 3 : a <= 1000 ? 4.5 : 6; return f(n, n, n); }
    const n = h <= 16.5 || (a <= 750 && h <= 25) ? 3 : h <= 25 ? 4 : h <= 45 ? 6 : 8;
    return f(n, n, n);
  },
  far: ({ use: u }) => (INDUSTRY.includes(u) ? { clause: 'CGDCR Tables 6.5, 6.8 and 6.9', value: 1, note: 'General industrial zone.' } : { clause: 'CGDCR Tables 6.5, 6.8 and 6.9', value: 1.8, note: 'Residential zone 1. Other zones differ.' }),
  farMax: ({ use: u }) => (INDUSTRY.includes(u) ? null : { clause: 'CGDCR Tables 6.5, 6.8 and 6.9', value: 2.7, note: 'With chargeable index.' }),
  coverage: none,
  maxHeight: ({ road: w }) => ({ clause: 'CGDCR 6.6, Table 6.23', value: under(w, [[9, 10], [12, 16.5], [18, 30], [36, 45], [INF, 70]]) }),
  minRoad: none,
  highRise: { clause: 'National Building Code 2016, Part 4', value: 15 }, rainwater: null, parts: NATIONAL,
};

const klRow = (q: RuleQuery): [number, number, number] => {
  const { use: u, floorArea: b } = q;
  if ((PLOTTED.includes(u) || u === 'shop' || u === 'restaurant') && b <= 200 && area(q) <= 125) return [1.8, 1, 0.6];
  if (isHome(u) || u === 'hotel') return [3, 1.5, 1];
  if (u === 'shop' || u === 'restaurant') return b <= 200 ? [3, 1.5, 1] : [3, 1.5, 1];
  if (u === 'warehouse') return b <= 300 ? [3, 1.5, 1] : [6, 3, 2];
  if (u === 'factory') return b <= 200 ? [3, 2, 2] : [3, 3, 3];
  if (u === 'hall') return b <= 500 ? [6, 2, 2] : b <= 800 ? [7.5, 3, 4] : [10.5, 3, 5];
  return b <= 500 ? [5, 2, 2] : [6, 3, 2];
};
const KL: RuleBook = {
  id: 'kl', state: 'Kerala', title: 'Kerala Municipality Building Rules', year: '2019, with the 29 October 2025 change',
  cities: ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Kollam', 'Kannur'],
  source: { label: 'Kerala Gazette, G.O. (P) No. 53/2025/LSGD', url: 'https://buildingpermit.lsgkerala.gov.in/Content/Rules/KBR2025.pdf' }, standing: 'official',
  has: 'Yards for every kind of building, coverage, floor space index, access width, stairs and exits.',
  missing: 'An August 2026 change, reported to allow a 2 m front yard for single homes on narrow unnotified roads, is not included. Village panchayats follow a separate set of rules.',
  setbacks: (q) => {
    const [front, rear, side] = klRow(q);
    // Half a metre more all round for each 3 m, or part of it, above 10 m.
    const more = q.height > 10 ? 0.5 * Math.ceil((q.height - 10) / 3 - 1e-9) : 0;
    return { clause: `KMBR 26, Table 4${more ? ' and 26(6)' : ''}`, value: set(front + more, rear + more, side + more, side + more), note: 'These are average yards. Parts of a wall may come closer.' };
  },
  far: ({ use: u }) => ({ clause: 'KMBR 27, Table 6', value: { house: 3, flat: 3, apartments: 3, hotel: 2.5, school: 2.5, hospital: 2.5, hall: 1.5, office: 3, shop: 3, restaurant: 3, factory: 3.5, warehouse: 3 }[u] }),
  farMax: ({ use: u }) => ({ clause: 'KMBR 27, Table 6', value: { house: 4, flat: 4, apartments: 4, hotel: 4, school: 3, hospital: 3.5, hall: 2.5, office: 4, shop: 4, restaurant: 4, factory: 4.5, warehouse: 4 }[u], note: 'With an extra fee for the additional area.' }),
  coverage: ({ use: u }) => ({ clause: 'KMBR 27, Table 6', value: { house: 65, flat: 65, apartments: 65, hotel: 65, school: 40, hospital: 50, hall: 40, office: 60, shop: 65, restaurant: 65, factory: 65, warehouse: 70 }[u] }),
  maxHeight: none,
  minRoad: ({ use: u, floorArea: b, units }) => {
    if (isHome(u)) return b <= 300 && units <= 1 ? null : { clause: 'KMBR 28, Table 7', value: upto(b, [[300, 1.2], [600, 2], [1000, 3], [4000, 3.6], [8000, 5], [18000, 6], [24000, 7], [INF, 8]]) };
    if (u === 'hotel') return { clause: 'KMBR 28, Table 8', value: upto(b, [[300, 2.4], [1000, 3], [4000, 3.6], [8000, 5], [18000, 6], [INF, 8]]) };
    if (u === 'factory') return { clause: 'KMBR 28, Table 8A', value: upto(b, [[300, 3], [1500, 3.6], [6000, 5], [INF, 6]]) };
    if (u === 'warehouse') return b > 1500 ? null : { clause: 'KMBR 28, Table 8A', value: b <= 500 ? 3.6 : 5 };
    return { clause: 'KMBR 28, Table 8', value: upto(b, [[300, 1.2], [1000, 3], [1500, 3.6], [6000, 5], [12000, 6], [18000, 7], [INF, 8]]) };
  },
  highRise: { clause: 'KMBR 80', value: 16, note: 'Or more than four floors.' },
  rainwater: { clause: 'KMBR 76', value: 0 },
  parts: { ...NATIONAL, bath: [2.2, 1.1], stair: ({ use: u }) => (u === 'house' ? 1.2 : NATIONAL.stair({ use: u, height: 0 } as RuleQuery) > 1.2 ? NATIONAL.stair({ use: u, height: 0 } as RuleQuery) : 1.2), travel: () => 30, clause: 'KMBR 33 to 35; room sizes from the national baseline', travelClause: 'KMBR 36(2)' },
};

const BLR: RuleBook = {
  id: 'blr', state: 'Karnataka', title: 'Revised Master Plan 2015 zonal regulations, as amended', year: '5 January 2026',
  cities: ['Bengaluru'],
  source: { label: 'Karnataka Gazette, UDD 235 MNJ 2025(E)', url: 'https://archive.org/details/in.gazette.karnataka_eo.2026-01-05.9676' }, standing: 'official',
  has: 'Setbacks for homes up to 12 m, height limits on small plots and narrow roads.',
  missing: 'Floor area ratio, commercial setbacks and homes above 12 m on plots over 250 m² were not in this notification.',
  setbacks: (q) => {
    const a = area(q), net = q.height - (q.stilt ? STILT : 0);
    if (!isHome(q.use) || (net > 12 && a > 250) || q.height > 15) return null;
    if (a > 4000) return { clause: 'UDD 235 MNJ 2025(E), Table 8(ii)', value: set(5, 5, 5, 5) };
    const clause = 'UDD 235 MNJ 2025(E), Table 8';
    if (a <= 60) return { clause, value: set(0.75, 0, 0.6, 0), note: 'The rear figure is unclear in the scanned gazette; a published guide says none is needed.' };
    if (a <= 150) return { clause, value: set(0.9, 0.7, 0.7, 0) };
    if (a <= 250) return { clause, value: set(1, 0.8, 0.8, 0.8) };
    return { clause, value: set(0.12 * q.plotD, 0.08 * q.plotD, 0.08 * q.plotW, 0.08 * q.plotW), note: '12% of the plot’s depth in front, 8% at the rear and sides.' };
  },
  far: none, farMax: none, coverage: none,
  maxHeight: (q) => (area(q) <= 250 ? { clause: 'UDD 235 MNJ 2025(E), Table 8 note 1', value: q.stilt ? 15 : 12, note: '12 m, not counting a parking floor.' } : q.road < 9 ? { clause: 'UDD 235 MNJ 2025(E), 4.1.2(b)', value: 15 } : null),
  minRoad: (q) => (q.use === 'apartments' ? { clause: 'UDD 235 MNJ 2025(E), 4.1.2(c)', value: 9 } : null),
  highRise: { clause: 'UDD 235 MNJ 2025(E), Table 8 note 6', value: 15, note: 'Fire rules of the National Building Code apply from this height.' },
  rainwater: null, parts: NATIONAL,
};

const DL: RuleBook = {
  id: 'dl', state: 'Delhi', title: 'Master Plan for Delhi 2021, clause 4.4.3', year: '2021',
  cities: ['New Delhi', 'Delhi'],
  source: { label: 'Quoted in Dr Amitabh Maini v Union of India, Delhi High Court, 16 December 2024', url: 'https://courtkutchehry.com/judgments/dr-amitabh-maini-vs-union-of-india-and-ors' }, standing: 'quoted',
  has: 'Setbacks, ground coverage, floor area ratio and number of homes for residential plots.',
  missing: 'Read from a court judgment, because the authority’s own site could not be opened. Heights, commercial plots and layout-specific setbacks are not included.',
  setbacks: (q) => (isHome(q.use) ? { clause: 'MPD-2021, 4.4.3 A(x)', value: upto(area(q), [[100, set(0, 0, 0, 0)], [250, set(3, 0, 0, 0)], [500, set(3, 3, 3, 0)], [2000, set(6, 3, 3, 3)], [10000, set(9, 6, 6, 6)], [INF, set(15, 9, 9, 9)]]), note: 'If the allowed coverage can’t be reached, the next smaller plot’s setbacks may be used.' } : null),
  far: (q) => (isHome(q.use) ? { clause: 'MPD-2021, 4.4.3 A', value: upto(area(q), [[100, 3.5], [250, 3], [750, 2.25], [1000, 1.5], [INF, 1.2]]) } : null),
  farMax: none,
  coverage: (q) => (isHome(q.use) ? { clause: 'MPD-2021, 4.4.3 A', value: upto(area(q), [[100, 90], [750, 75], [1000, 50], [INF, 40]]) } : null),
  maxHeight: none, minRoad: none,
  highRise: { clause: 'National Building Code 2016, Part 4', value: 15 }, rainwater: null, parts: NATIONAL,
};

const KOL: RuleBook = {
  id: 'kol', state: 'West Bengal', title: 'Kolkata Municipal Corporation Building Rules', year: '2009',
  cities: ['Kolkata'],
  source: { label: 'Copy of the 2009 rules on LegitQuest', url: 'https://legitquest.com/act/kolkata-municipal-corporation-building-rules-2009/b006' }, standing: 'reproduced',
  has: 'Open spaces for homes by height, floor area ratio and height by road width, ground coverage.',
  missing: 'Read from a legal site’s copy, not the corporation’s own file. A change proposed in April 2025 could not be opened. Howrah and New Town follow other rules.',
  setbacks: (q) => {
    if (!isHome(q.use) || q.height > 60) return null;
    return { clause: 'KMC Building Rules 2009, rule 62', value: upto(q.height, [[7, set(1.2, 2, 1.2, 1.2)], [10, set(1.2, 3, 1.2, 1.2)], [12.5, set(1.2, 3, 1.2, 1.5)], [15.5, set(2, 4, 1.5, 2.5)], [20, set(3.5, 5, 4, 4)], [25.5, set(5, 6.5, 5, 5)], [40, set(6, 8.5, 6.5, 6.5)], [INF, set(8, 10, 8, 8)]]) };
  },
  far: (q) => (isHome(q.use) && q.road > 2.4 ? { clause: 'KMC Building Rules 2009, rule 69, Table 3', value: upto(q.road, [[3.5, 1.25], [7, 1.75], [9, 2], [15, 2.25], [20, 2.5], [24, 2.75], [INF, 3]]) } : null),
  farMax: none,
  coverage: (q) => {
    const a = area(q);
    // Between 200 and 500 m² the rules interpolate.
    const mix = (small: number, big: number) => (a <= 200 ? small : a >= 500 ? big : small + ((big - small) * (a - 200)) / 300);
    return { clause: 'KMC Building Rules 2009, rule 70, Table 4', value: a > 5000 ? (isHome(q.use) ? 45 : 35) : isHome(q.use) ? mix(60, 50) : q.use === 'school' ? mix(50, 45) : 40 };
  },
  maxHeight: ({ road: w }) => (w > 15 ? null : w <= 2.4 ? null : { clause: 'KMC Building Rules 2009, rule 74, Table 5', value: upto(w, [[3, 7], [5, 10], [7, 12.5], [9, 20], [12, 40], [INF, 60]]) }),
  minRoad: (q) => (isHome(q.use) ? { clause: 'KMC Building Rules 2009, rule 69, Table 3', value: 2.4 } : null),
  highRise: { clause: 'National Building Code 2016, Part 4', value: 15 }, rainwater: null, parts: { ...NATIONAL, plinth: 0.6, clause: 'KMC Building Rules 2009, rule 2(46) for the plinth; other sizes from the national baseline' },
};

export const BASELINE: RuleBook = {
  id: 'in', state: 'Anywhere else in India', title: 'National baseline', year: '2016',
  cities: [], source: { label: 'Bureau of Indian Standards, National Building Code', url: 'https://www.bis.gov.in/others/national-building-code/' }, standing: 'baseline',
  has: 'Room sizes, stairs, exits, plinth and fire safety from the National Building Code.',
  missing: 'Setbacks, floor area and height are set locally. Type in the figures from your municipality and Nexora will check against them.',
  setbacks: none, farMax: none, far: none, coverage: none, maxHeight: none, minRoad: none,
  highRise: { clause: 'National Building Code 2016, Part 4', value: 15 }, rainwater: null, parts: NATIONAL,
};

/** Height of an open parking floor under a building, in metres. */
export const STILT = 3;
export const BOOKS: RuleBook[] = [UP, MH, TN, GJ, KL, BLR, DL, KOL];
export const bookById = (id: string): RuleBook => BOOKS.find((b) => b.id === id) ?? BASELINE;
export const bookFor = (city: string): RuleBook => BOOKS.find((b) => b.cities.includes(city)) ?? BASELINE;
/** Most of these rules cover a whole state. A few towns inside them run their own. */
const STATEWIDE: Record<string, string> = { 'uttar pradesh': 'up', maharashtra: 'mh', 'tamil nadu': 'tn', kerala: 'kl' };
const APART = ['mumbai', 'noida', 'greater noida', 'navi mumbai', 'lonavala'];
export function bookForPlace(p: { name: string; region: string }): RuleBook {
  const name = p.name.trim().toLowerCase();
  if (APART.includes(name)) return BASELINE;
  if (/delhi/i.test(p.region) || name === 'delhi') return DL;
  const city = BOOKS.find((b) => b.cities.some((c) => c.toLowerCase() === name));
  return city ?? bookById(STATEWIDE[p.region.trim().toLowerCase()] ?? 'in');
}
export const isStale = (today: string): boolean => (Date.parse(today) - Date.parse(CHECKED)) / 86_400_000 > STALE_DAYS;

/** Fire service clearance: height, or a large floor in a building the public uses. */
export function needsFireClearance(q: RuleQuery, book: RuleBook): boolean {
  if (q.height >= Math.min(book.highRise.value, 15)) return true;
  if (q.use === 'hall') return true;
  if ((q.use === 'school' || q.use === 'hospital') && q.height >= 9) return true;
  return !isHome(q.use) && q.footprint > 500;
}
export const FIRE_CLAUSE = 'National Building Code 2016, Part 4, 1.2, as listed in UP 2025, 10.1.3';

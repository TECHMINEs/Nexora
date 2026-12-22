// The building designer: a plot, a building on it, room layouts, and protection choices.
// checkDesign() compares it with the loaded rules; toInput() turns it into the same questionnaire
// an existing building fills in, so the loss model treats both alike. Pure: no storage, no UI.
import { bookById, FIRE_CLAUSE, needsFireClearance, STILT, type Found, type RuleBook, type RuleQuery, type Setbacks } from '@/lib/rules';
import { quakeLevel, windLevel, type Zone } from '@/lib/towns';
import { BLANK_INPUT, type AssessmentInput, type ExposureLevel } from './assessment';
import { isHome, isUse, profileOf, type BuildingUse } from './uses';

export type LevelKey = 'B' | 'S' | 'G' | 'U';
export type RoomKind =
  | 'bedroom' | 'living' | 'kitchen' | 'bath' | 'store' | 'stair' | 'lift' | 'corridor' | 'electrical' | 'generator' | 'parking'
  | 'office' | 'sales' | 'dining' | 'guest' | 'ward' | 'treatment' | 'classroom' | 'hall' | 'storage' | 'production' | 'reception';
export interface Room { id: string; kind: RoomKind; x: number; y: number; w: number; d: number }
export interface Gaps { front: number; rear: number; left: number; right: number }
/** Limits typed in by the owner from their own authority. Zero means not given. */
export interface OwnRules { front: number; rear: number; side1: number; side2: number; far: number; coverage: number; height: number }
export interface Design {
  bookId: string; zone: Zone; zoneFrom: string; wind: number | null;
  plotW: number; plotD: number; road: number; use: BuildingUse; units: number;
  gaps: Gaps; floors: number; floorH: number; plinth: number; stilt: boolean; basement: boolean;
  stairW: number;
  /** Doors to the open air on the ground: front, then rear, left and right. */
  exits: number; plans: Record<LevelKey, Room[]>;
  /** Deepest water the owner has seen or been told of at the plot, in metres. */
  floodDepth: number; floodLevel: ExposureLevel;
  frame: boolean; roof: boolean; drains: boolean; fire: boolean; rainTank: boolean; ramp: boolean; backupHours: number;
  /** Rupees a square metre, and contents in lakh. */
  rate: number; equipment: number; stock: number;
  own: OwnRules;
}

export const ROOM: Record<RoomKind, { label: string; live: boolean }> = {
  bedroom: { label: 'Bedroom', live: true }, living: { label: 'Living room', live: true }, kitchen: { label: 'Kitchen', live: false }, bath: { label: 'Bathroom', live: false },
  store: { label: 'Store', live: false }, stair: { label: 'Stairs', live: false }, lift: { label: 'Lift', live: false }, corridor: { label: 'Corridor', live: false },
  electrical: { label: 'Electrical room', live: false }, generator: { label: 'Generator', live: false }, parking: { label: 'Parking', live: false },
  office: { label: 'Office', live: true }, sales: { label: 'Shop floor', live: true }, dining: { label: 'Dining area', live: true }, guest: { label: 'Guest room', live: true },
  ward: { label: 'Ward', live: true }, treatment: { label: 'Treatment room', live: true }, classroom: { label: 'Classroom', live: true }, hall: { label: 'Hall', live: true },
  storage: { label: 'Storage', live: false }, production: { label: 'Work floor', live: true }, reception: { label: 'Reception', live: true },
};
/** What a person can add for each kind of building, besides the parts every building has. */
const COMMON_ROOMS: RoomKind[] = ['corridor', 'stair', 'lift', 'bath', 'store', 'electrical', 'generator', 'parking'];
const USE_ROOMS: Record<BuildingUse, RoomKind[]> = {
  house: ['bedroom', 'living', 'kitchen', 'dining', 'office'], flat: ['bedroom', 'living', 'kitchen'], apartments: ['living', 'bedroom', 'kitchen', 'reception'],
  shop: ['sales', 'office', 'storage'], office: ['office', 'reception', 'kitchen'], restaurant: ['dining', 'kitchen', 'reception', 'storage'],
  hotel: ['guest', 'reception', 'dining', 'kitchen'], warehouse: ['storage', 'office'], factory: ['production', 'storage', 'office'],
  hospital: ['ward', 'treatment', 'reception', 'office'], school: ['classroom', 'office', 'hall', 'reception'], hall: ['hall', 'reception', 'kitchen'],
};
export const roomsFor = (use: BuildingUse): RoomKind[] => [...USE_ROOMS[use], ...COMMON_ROOMS];

const EPS = 0.011;
const r2 = (n: number) => Math.round(n * 20) / 20; // 5 cm grid
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
let counter = 0;
export const roomId = (): string => `r${Date.now().toString(36)}${(counter++).toString(36)}`;

export const buildW = (d: Design): number => Math.max(0, r2(d.plotW - d.gaps.left - d.gaps.right));
export const buildD = (d: Design): number => Math.max(0, r2(d.plotD - d.gaps.front - d.gaps.rear));
export const footprint = (d: Design): number => buildW(d) * buildD(d);
export const heightOf = (d: Design): number => d.floors * d.floorH + (d.stilt ? STILT : 0) + d.plinth;
export const floorArea = (d: Design): number => footprint(d) * d.floors;
export const levelsOf = (d: Design): LevelKey[] => [...(d.basement ? ['B' as const] : []), ...(d.stilt ? ['S' as const] : []), ...(d.stilt ? [] : ['G' as const]), ...(d.floors > 1 || d.stilt ? ['U' as const] : [])];
export const levelName = (d: Design, k: LevelKey): string => (k === 'B' ? 'Basement' : k === 'S' ? 'Parking floor' : k === 'G' ? 'Ground floor' : d.stilt ? (d.floors > 1 ? 'Every floor above' : 'First floor') : d.floors > 2 ? 'Every upper floor' : 'First floor');

export function queryOf(d: Design): RuleQuery {
  return { use: d.use, plotW: d.plotW, plotD: d.plotD, road: d.road, floors: d.floors, units: d.units, height: heightOf(d), stilt: d.stilt, footprint: footprint(d), floorArea: floorArea(d) };
}

/** The loaded setbacks, or the owner's own figures where the book has none. */
export function requiredSetbacks(d: Design, q = queryOf(d)): Found<Setbacks> | null {
  const book = bookById(d.bookId).setbacks(q);
  if (book) return book;
  const { front, rear, side1, side2 } = d.own;
  return front || rear || side1 || side2 ? { value: { front, rear, side1, side2 }, clause: 'Your own figures' } : null;
}
const own = (n: number): Found<number> | null => (n > 0 ? { value: n, clause: 'Your own figures' } : null);

/** Puts the larger required side gap on whichever side already has more room. */
export function sideNeeds(s: Setbacks, g: Gaps): { left: number; right: number } {
  const big = Math.max(s.side1, s.side2), small = Math.min(s.side1, s.side2);
  return g.left >= g.right ? { left: big, right: small } : { left: small, right: big };
}

// ---------------------------------------------------------------------------------------------
// Suggested layouts

interface Want { kind: RoomKind; area: number; min: number }
const w = (kind: RoomKind, area: number, min: number): Want => ({ kind, area, min });
/** `open` means one large room with the small ones in a strip along the back, instead of rooms off a corridor. */
interface Programme { fixed: Want[]; repeat: Want[]; corridor: number; open?: boolean }

/** About one bathroom for every two or three bedrooms. */
const baths = (n: number): Want[] => Array.from({ length: clamp(Math.round(n), 1, 4) }, () => w('bath', 4.2, 1.5));

function programme(use: BuildingUse, level: LevelKey, area: number): Programme {
  const g = level === 'G';
  switch (use) {
    case 'house': case 'flat': return g
      ? { fixed: [w('living', area * 0.3, 3), w('kitchen', clamp(area * 0.12, 6, 16), 2.1), ...baths(area / 80)], repeat: area > 45 ? [w('bedroom', 14, 2.7)] : [], corridor: 1.1 }
      : { fixed: baths(area / 50), repeat: [w('bedroom', 15, 2.7)], corridor: 1.1 };
    case 'apartments': return { fixed: g ? [w('reception', 14, 2.4), w('electrical', 8, 2)] : [], repeat: [w('living', 18, 3), w('kitchen', 7, 2.1), w('bedroom', 13, 2.7), w('bath', 3.6, 1.4)], corridor: 1.5 };
    case 'shop': return { fixed: [w('storage', clamp(area * 0.12, 6, 60), 2.4), w('bath', 4, 1.5), ...(g ? [w('electrical', 5, 1.6)] : [])], repeat: [w('sales', 60, 4)], corridor: 1.5, open: true };
    case 'office': return { fixed: [w('bath', 8, 2), ...(g ? [w('reception', 20, 3), w('electrical', 7, 2)] : [])], repeat: [w('office', 28, 3)], corridor: 1.5 };
    case 'restaurant': return { fixed: g ? [w('kitchen', clamp(area * 0.22, 10, 90), 3), w('storage', 8, 2), w('bath', 6, 1.8), w('electrical', 5, 1.6)] : [w('bath', 6, 1.8), w('storage', 6, 1.8)], repeat: [w('dining', 60, 4)], corridor: 1.5, open: true };
    case 'hotel': return { fixed: g ? [w('reception', 30, 4), w('dining', clamp(area * 0.18, 20, 120), 4), w('kitchen', clamp(area * 0.08, 12, 45), 3), w('electrical', 9, 2), w('bath', 7, 2)] : [w('store', 6, 1.8)], repeat: [w('guest', 22, 3)], corridor: 1.5 };
    case 'warehouse': return { fixed: [w('office', 14, 2.7), w('bath', 5, 1.6), ...(g ? [w('electrical', 7, 2)] : [])], repeat: [w('storage', 250, 6)], corridor: 2, open: true };
    case 'factory': return { fixed: [w('storage', clamp(area * 0.12, 8, 120), 3), w('office', 14, 2.7), w('bath', 6, 1.8), ...(g ? [w('electrical', 9, 2)] : [])], repeat: [w('production', 200, 6)], corridor: 2, open: true };
    case 'hospital': return { fixed: [w('bath', 8, 2), w('store', 7, 2), ...(g ? [w('reception', 30, 4), w('electrical', 10, 2.4)] : [])], repeat: g ? [w('treatment', 18, 3)] : [w('ward', 40, 4.5)], corridor: 2.4 };
    case 'school': return { fixed: [w('bath', 14, 2.4), ...(g ? [w('office', 20, 3), w('electrical', 7, 2)] : [])], repeat: [w('classroom', 46, 5)], corridor: 2 };
    case 'hall': return { fixed: g ? [w('kitchen', 18, 3), w('store', 8, 2), w('bath', 16, 2.4), w('electrical', 8, 2)] : [w('bath', 12, 2.4), w('store', 8, 2)], repeat: [w('hall', 400, 8)], corridor: 2, open: true };
  }
}

/**
 * Lays rooms along a corridor that runs the long way: on both sides of it when the building is deep enough,
 * otherwise on one. Open buildings get one big room with a service strip behind it. Staircases are added
 * until nobody has too far to walk. A starting point to edit, not a finished plan.
 */
export function suggestPlan(d: Design, level: LevelKey): Room[] {
  const need = stairsNeeded(d), limit = bookById(d.bookId).parts.travel(d.use);
  let plan = layOut(d, level, need);
  for (let n = need + 1; n <= 4 && level !== 'G'; n++) {
    if ((longestWalk({ ...d, plans: { ...d.plans, [level]: plan } }, level) ?? 0) <= limit) break;
    plan = layOut(d, level, n);
  }
  return plan;
}

/** Leaves out rooms, last first, when even their smallest widths don't fit side by side. One room always stays. */
function thatFit(row: Want[], long: number, rigid: (x: Want) => boolean): Want[] {
  const out = [...row];
  while (out.reduce((s, x) => s + x.min, 0) > long + 0.3) {
    const soft = out.filter((x) => !rigid(x));
    if (soft.length < 2) break;
    out.splice(out.lastIndexOf(soft[soft.length - 1]), 1);
  }
  return out;
}

/** Fits room lengths into the space: big rooms give way first, each down to its smallest useful width. */
function lengths(row: Want[], long: number, depth: number, rigid: (x: Want) => boolean): number[] {
  const soft = row.filter((x) => !rigid(x));
  // On a very small floor even the stairs have to give; the checks then say they are too narrow.
  const stiff = row.filter(rigid).reduce((s, x) => s + x.min, 0), squeeze = Math.min(1, (long * (soft.length ? 0.8 : 1)) / (stiff || 1));
  const len = (x: Want) => (rigid(x) ? x.min * squeeze : Math.max(x.min, x.area / depth));
  const space = Math.max(0.1, long - stiff * squeeze);
  const wish = soft.reduce((s, x) => s + len(x), 0), least = soft.reduce((s, x) => s + x.min, 0);
  const out = row.map((x) => r2(rigid(x) ? len(x) : wish <= space ? (len(x) * space) / wish : least < space ? x.min + ((len(x) - x.min) * (space - least)) / (wish - least) : (x.min * space) / least));
  // Rounding leaves a few centimetres, which the largest room can spare.
  const big = out.indexOf(Math.max(...out.filter((_, i) => soft.length === 0 || !rigid(row[i]))));
  out[big] = Math.max(0.5, r2(out[big] + long - out.reduce((s, n) => s + n, 0)));
  return out;
}

function layOut(d: Design, level: LevelKey, stairs: number): Room[] {
  const W = buildW(d), D = buildD(d);
  if (W < 2.5 || D < 2.5) return [];
  const out: Room[] = [];
  const add = (kind: RoomKind, x: number, y: number, rw: number, rd: number) => out.push({ id: `${level}${out.length}`, kind, x: r2(x), y: r2(y), w: r2(rw), d: r2(rd) });
  const multi = d.floors > 1 || d.stilt || d.basement;
  const count = multi ? stairs : 0;
  const stairLong = r2(d.stairW * 2 + 0.2);
  const isCore = (x: Want) => x.kind === 'stair' || x.kind === 'lift';
  const stair = w('stair', 0, stairLong), lift = w('lift', 0, 1.8);

  // Parking and basements: staircases in the corners, everything else open.
  if (level === 'B' || level === 'S') {
    const sd = Math.min(5, D * 0.45), sw = Math.min(stairLong, W * 0.4);
    if (count === 0) { add('parking', 0, 0, W, D); return out; }
    const strip = lengths([stair, ...(liftNeeded(d) ? [lift] : []), w('store', 6 * sd, 1), ...(count > 1 ? [stair] : [])], W, sd, isCore);
    const kinds: RoomKind[] = ['stair', ...(liftNeeded(d) ? ['lift' as const] : []), 'parking', ...(count > 1 ? ['stair' as const] : [])];
    let u = 0;
    kinds.forEach((k, i) => { add(k, u, 0, strip[i], sd); u += strip[i]; });
    if (count > 2) { add('stair', 0, D - sd, sw, sd); if (count > 3) add('stair', W - sw, D - sd, sw, sd); add('parking', sw, D - sd, W - sw * (count > 3 ? 2 : 1), sd); }
    add('parking', 0, sd, W, D - sd * (count > 2 ? 2 : 1));
    return out;
  }

  const plan = programme(d.use, level, W * D);
  const core = [...(count ? [stair] : []), ...(liftNeeded(d) ? [lift] : [])];

  if (plan.open) {
    const rear = thatFit([...core, ...plan.fixed, ...(count > 1 ? [stair] : [])], W, isCore);
    const wants = rear.reduce((s, x) => s + (isCore(x) ? x.min * 4 : x.area), 0);
    const strip = r2(clamp(Math.max(wants / W, count ? Math.min(4, D * 0.4) : 0, 2.2), 1.5, Math.min(6, D * 0.45)));
    const ls = lengths(rear, W, strip, isCore);
    let u = 0;
    rear.forEach((x, i) => { add(x.kind, u, 0, ls[i], strip); u += ls[i]; });
    const main = plan.repeat[0].kind, sd = Math.min(4, D * 0.3);
    if (count > 2) {
      add('stair', 0, D - sd, stairLong, sd);
      if (count > 3) add('stair', W - stairLong, D - sd, stairLong, sd);
      add(main, stairLong, D - sd, W - stairLong * (count > 3 ? 2 : 1), sd);
    }
    add(main, 0, strip, W, D - strip - (count > 2 ? sd : 0));
    return out;
  }

  const long = Math.max(W, D), cross = Math.min(W, D), across = W >= D;
  // u runs along the building, v across it. The second row faces the road when the building is wide.
  const put = (kind: RoomKind, u: number, v: number, lu: number, lv: number) => (across ? add(kind, u, v, lu, lv) : add(kind, v, u, lv, lu));
  const both = cross >= plan.corridor + 6;
  const c = r2(Math.min(plan.corridor, cross * 0.3));
  const depth = r2(both ? (cross - c) / 2 : cross - c);
  const len = (x: Want) => (isCore(x) ? x.min : Math.max(x.min, x.area / depth));
  const rows: Want[][] = both ? [[...core], []] : [[...core]];
  const last = rows.length - 1;
  const used = rows.map((row) => row.reduce((s, x) => s + len(x), 0));
  if (count > 1) used[last] += stairLong;
  if (count > 2) used[0] += stairLong;
  if (count > 3) used[last] += stairLong;
  for (const x of plan.fixed) { const k = both && used[1] <= used[0] ? 1 : 0; rows[k].push(x); used[k] += len(x); }
  // Fill what is left of each side with the rooms the building is for.
  let turn = 0;
  for (let n = 0; n < 200 && plan.repeat.length; n++) {
    const x = plan.repeat[turn % plan.repeat.length], k = used.indexOf(Math.min(...used));
    if (long - used[k] < len(x) * 0.6) break;
    rows[k].push(x); used[k] += len(x); turn++;
  }
  // A third and fourth staircase go halfway along, where they shorten the walk most.
  if (count > 2) rows[0].splice(Math.ceil(rows[0].length / 2), 0, stair);
  if (count > 3) rows[last].splice(Math.floor(rows[last].length / 2), 0, stair);
  if (count > 1) rows[last].push(stair);
  rows.map((row) => thatFit(row, long, isCore)).forEach((row, k) => {
    const v = k === 0 ? 0 : depth + c, lv = k === 0 ? depth : cross - depth - c;
    if (row.length === 0) { put(plan.repeat[0]?.kind ?? 'store', 0, v, long, lv); return; }
    let u = 0;
    lengths(row, long, depth, isCore).forEach((l, i) => { put(row[i].kind, u, v, l, lv); u += l; });
  });
  put('corridor', 0, depth, long, c);
  return out;
}

export const suggestAll = (d: Design): Design => ({ ...d, plans: { B: suggestPlan(d, 'B'), S: suggestPlan(d, 'S'), G: suggestPlan(d, 'G'), U: suggestPlan(d, 'U') } });

/** After a change to the floors, redraws only the floors whose stairs no longer make sense. */
export function restack(d: Design): Design {
  const multi = d.floors > 1 || d.stilt || d.basement;
  const plans = { ...d.plans };
  for (const l of levelsOf(d)) {
    const have = plans[l].filter((r) => r.kind === 'stair').length;
    if (plans[l].length === 0 || (multi ? have === 0 : have > 0)) plans[l] = suggestPlan(d, l);
  }
  return { ...d, plans };
}

/** Stretches every room with the building, so changing the plot or the gaps keeps the layout. */
export function refit(before: Design, after: Design): Design {
  const sx = buildW(after) / (buildW(before) || 1), sy = buildD(after) / (buildD(before) || 1);
  if (sx === 1 && sy === 1) return after;
  const fit = (rooms: Room[]) => rooms.map((r) => ({ ...r, x: r2(r.x * sx), y: r2(r.y * sy), w: Math.max(0.5, r2(r2((r.x + r.w) * sx) - r2(r.x * sx))), d: Math.max(0.5, r2(r2((r.y + r.d) * sy) - r2(r.y * sy))) }));
  return { ...after, plans: { B: fit(after.plans.B), S: fit(after.plans.S), G: fit(after.plans.G), U: fit(after.plans.U) } };
}
export const placeRoom = (d: Design, r: Room): Room => {
  const W = buildW(d), D = buildD(d);
  const rw = clamp(r2(r.w), 0.6, W), rd = clamp(r2(r.d), 0.6, D);
  return { ...r, w: rw, d: rd, x: clamp(r2(r.x), 0, r2(W - rw)), y: clamp(r2(r.y), 0, r2(D - rd)) };
};
const overlap = (a: Room, b: Room) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.d, b.y + b.d) - Math.max(a.y, b.y));

// ---------------------------------------------------------------------------------------------
// Checks

const PEOPLE_PER: Record<BuildingUse, number> = { house: 12.5, flat: 12.5, apartments: 12.5, hotel: 12.5, shop: 3, restaurant: 1.5, office: 10, factory: 10, warehouse: 30, hospital: 15, school: 4, hall: 1.5 };
export const peopleOnFloor = (d: Design): number => Math.ceil(footprint(d) / PEOPLE_PER[d.use]);
export function stairsNeeded(d: Design): number {
  const q = queryOf(d);
  if (d.bookId === 'kl' && d.floors + (d.basement ? 1 : 0) + (d.stilt ? 1 : 0) > 3) return 2;
  return q.height >= 15 || (!isHome(d.use) && (q.footprint > 500 || d.use === 'hall')) ? 2 : 1;
}
export const liftNeeded = (d: Design): boolean => heightOf(d) > 15 || (d.use === 'hospital' && d.floors > 1) || (d.floors >= 5 && d.use !== 'house');

/** Where the outside doors are: front, rear, left, right, in that order. */
export const doors = (d: Design): number[][] => { const W = buildW(d), D = buildD(d); return [[W / 2, D], [W / 2, 0], [0, D / 2], [W, D / 2]].slice(0, d.exits); };

/** Longest walk on a floor from any room's far corner to the nearest staircase, or to the front door on the ground. */
export function longestWalk(d: Design, level: LevelKey): number | null {
  const rooms = d.plans[level];
  // Stairs are the way out of every floor but the ground, where it is the doors.
  const goals = level === 'G' || level === 'S' ? doors(d) : rooms.filter((r) => r.kind === 'stair').map((r) => [r.x + r.w / 2, r.y + r.d / 2]);
  if (goals.length === 0) return null;
  const from = rooms.filter((r) => r.kind !== 'stair' && r.kind !== 'lift' && r.kind !== 'corridor');
  if (from.length === 0) return 0;
  return Math.max(...from.flatMap((r) => [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.d], [r.x + r.w, r.y + r.d]])
    .map(([x, y]) => Math.min(...goals.map(([gx, gy]) => Math.abs(x - gx) + Math.abs(y - gy)))));
}

/** Narrowest gap that still lets a window open and give light, in metres. */
export const WINDOW_GAP = 0.9;
export function hasDaylight(d: Design, r: Room): boolean {
  const W = buildW(d), D = buildD(d), at = (a: number, b: number) => Math.abs(a - b) < 0.12, g = d.gaps, open = (n: number) => n + EPS >= WINDOW_GAP;
  return (at(r.y, 0) && open(g.rear)) || (at(r.y + r.d, D) && open(g.front)) || (at(r.x, 0) && open(g.left)) || (at(r.x + r.w, W) && open(g.right));
}

export type CheckState = 'ok' | 'fix' | 'ask';
export type CheckTopic = 'plot' | 'inside' | 'safety' | 'services';
export interface Check {
  id: string; topic: CheckTopic; state: CheckState; title: string; params?: Record<string, string | number>;
  /** Metres, square metres or a bare number, so the page can show the visitor's own units. */
  have?: number; need?: number; unit?: 'm' | 'm2' | 'x' | '%' | ''; most?: boolean;
  clause: string; note?: string; practice?: boolean; fix?: (d: Design) => Design;
}


export function checkDesign(d: Design): Check[] {
  const q = queryOf(d), book: RuleBook = bookById(d.bookId), out: Check[] = [];
  const home = isHome(d.use), W = buildW(d), D = buildD(d);
  const plotArea = d.plotW * d.plotD;
  const least = (id: string, topic: CheckTopic, title: string, have: number, need: number, unit: Check['unit'], clause: string, more: Partial<Check> = {}) => out.push({ id, topic, title, have, need, unit, clause, state: have + EPS >= need ? 'ok' : 'fix', ...more });
  const most = (id: string, topic: CheckTopic, title: string, have: number, need: number, unit: Check['unit'], clause: string, more: Partial<Check> = {}) => out.push({ id, topic, title, have, need, unit, clause, most: true, state: have - EPS <= need ? 'ok' : 'fix', ...more });
  const ask = (id: string, topic: CheckTopic, title: string, note: string) => out.push({ id, topic, title, state: 'ask', clause: book.title, note });
  const refitGaps = (g: Partial<Gaps>) => (x: Design) => refit(x, { ...x, gaps: { ...x.gaps, ...g } });

  // On the plot
  const set = requiredSetbacks(d, q);
  if (set) {
    const side = sideNeeds(set.value, d.gaps), up = (n: number) => Math.ceil(n * 20 - 1e-6) / 20;
    const room = d.plotW - side.left - side.right >= 2.5 && d.plotD - set.value.front - set.value.rear >= 2.5;
    const fixer = (g: Partial<Gaps>) => (room ? refitGaps(g) : undefined);
    least('front', 'plot', 'Gap in front', d.gaps.front, set.value.front, 'm', set.clause, { note: set.note, fix: fixer({ front: up(set.value.front) }) });
    least('rear', 'plot', 'Gap at the rear', d.gaps.rear, set.value.rear, 'm', set.clause, { fix: fixer({ rear: up(set.value.rear) }) });
    least('left', 'plot', 'Gap on the left', d.gaps.left, side.left, 'm', set.clause, { fix: fixer({ left: up(side.left) }) });
    least('right', 'plot', 'Gap on the right', d.gaps.right, side.right, 'm', set.clause, { fix: fixer({ right: up(side.right) }) });
  } else ask('setbacks', 'plot', 'Gaps around the building', 'Not loaded for this place or this kind of building. Type in the figures your authority gives you.');

  const far = book.far(q) ?? own(d.own.far), farMax = book.farMax(q);
  if (far && plotArea > 0) {
    const have = floorArea(d) / plotArea;
    const over = have > far.value + EPS, canBuy = over && farMax && have <= farMax.value + EPS;
    const fits = Math.floor((far.value * plotArea) / (footprint(d) || 1));
    out.push({ id: 'far', topic: 'plot', title: 'Total floor area for the plot', have, need: far.value, unit: 'x', most: true, clause: far.clause, state: !over ? 'ok' : canBuy ? 'ask' : 'fix',
      note: canBuy ? 'Above the basic limit but within what can be bought from the authority.' : far.note, fix: over && fits >= 1 ? (x) => ({ ...x, floors: fits }) : undefined });
  } else ask('far', 'plot', 'Total floor area for the plot', 'The floor area ratio is not loaded here. Ask for the figure for your plot and road.');

  const cover = book.coverage(q) ?? own(d.own.coverage);
  if (cover && plotArea > 0) most('coverage', 'plot', 'Share of the plot covered', (100 * footprint(d)) / plotArea, cover.value, '%', cover.clause, { fix: (x) => refit(x, underCoverage(x)) });
  const top = book.maxHeight(q) ?? own(d.own.height);
  if (top) {
    const fits = Math.floor((top.value - d.plinth - (d.stilt ? STILT : 0) + EPS) / d.floorH);
    most('height', 'plot', 'Height', q.height, top.value, 'm', top.clause, { note: top.note, fix: fits >= 1 ? (x) => ({ ...x, floors: fits }) : undefined });
  } else ask('height', 'plot', 'Height', 'No fixed limit is loaded. Ask your authority, and the airport if one is near.');
  const road = book.minRoad(q);
  if (road) least('road', 'plot', 'Width of the road', d.road, road.value, 'm', road.clause, { note: road.note });

  // Inside
  const p = book.parts;
  const levels = levelsOf(d);
  least('ceiling', 'inside', 'Floor to ceiling', d.floorH - 0.15, p.ceiling(d.use), 'm', p.clause, { note: 'Allows 15 cm for the slab.', fix: (x) => ({ ...x, floorH: Math.ceil((p.ceiling(x.use) + 0.15) * 20 - 1e-6) / 20 }) });
  let liveSeen = 0;
  for (const level of levels) {
    const rooms = d.plans[level];
    const at = levelName(d, level);
    for (const r of rooms) {
      const a = r.w * r.d, narrow = Math.min(r.w, r.d);
      const size = r.kind === 'kitchen' && home ? p.kitchen : r.kind === 'bath' ? p.bath : ROOM[r.kind].live && home ? (liveSeen++ === 0 ? p.room : p.room2) : null;
      if (!size) continue;
      const [needA, needW] = size;
      if (a + EPS < needA || narrow + EPS < needW) out.push({ id: `room-${level}-${r.id}`, topic: 'inside', state: 'fix', title: '{r} is too small ({f})', params: { r: ROOM[r.kind].label, f: at }, have: a + EPS < needA ? a : narrow, need: a + EPS < needA ? needA : needW, unit: a + EPS < needA ? 'm2' : 'm', clause: p.clause });
    }
    const clash = rooms.some((r, i) => rooms.slice(i + 1).some((s) => overlap(r, s) > 0.05));
    if (clash) out.push({ id: `overlap-${level}`, topic: 'inside', state: 'fix', title: 'Rooms overlap ({f})', params: { f: at }, clause: 'Layout', practice: true });
  }
  // A wall on the boundary can't have a window, so rooms people use need another way to get daylight.
  const dark = levels.filter((l) => l === 'G' || l === 'U').flatMap((l) => d.plans[l].filter((r) => ROOM[r.kind].live && !hasDaylight(d, r)));
  if (dark.length) out.push({ id: 'light', topic: 'inside', state: 'ask', title: 'Rooms with no outside wall for a window', have: dark.length, unit: '', clause: 'Good practice', practice: true, note: 'Widen the gap beside them, move them to the front or rear, or plan a courtyard or light shaft.' });
  if (!out.some((c) => c.id.startsWith('room-'))) out.push({ id: 'rooms', topic: 'inside', state: 'ok', title: 'Room sizes', clause: p.clause });

  // Getting out
  const multi = d.floors > 1 || d.stilt || d.basement;
  if (multi) {
    const need = p.stair(q);
    least('stairw', 'safety', 'Width of the stairs', d.stairW, need, 'm', p.clause, { fix: (x) => ({ ...x, stairW: need }) });
    const count = stairsNeeded(d);
    for (const level of levels) {
      const have = d.plans[level].filter((r) => r.kind === 'stair').length;
      least(`stairs-${level}`, 'safety', 'Staircases ({f})', have, count, '', count > 1 ? 'National Building Code 2016, Part 4' : p.clause, { params: { f: levelName(d, level) }, fix: (x) => ({ ...x, plans: { ...x.plans, [level]: suggestPlan(x, level) } }) });
    }
  }
  for (const level of levels) {
    const walk = longestWalk(d, level);
    if (walk !== null && walk > 0) most(`walk-${level}`, 'safety', 'Longest walk to a way out ({f})', walk, p.travel(d.use), 'm', p.travelClause, { params: { f: levelName(d, level) }, note: 'Measured around corners, from the farthest corner of a room.', fix: level === 'G' || level === 'S' ? (d.exits < 4 ? (x) => ({ ...x, exits: Math.min(4, x.exits + 1) }) : undefined) : (x) => { const plan = suggestPlan(x, level); return (longestWalk({ ...x, plans: { ...x.plans, [level]: plan } }, level) ?? 0) < walk ? { ...x, plans: { ...x.plans, [level]: plan } } : x; } });
  }
  out.push(needsFireClearance(q, book)
    ? { id: 'fire', topic: 'safety', state: 'ask', title: 'Fire service clearance', clause: FIRE_CLAUSE, note: 'A building of this kind and size needs a fire safety certificate before it can open.' }
    : { id: 'fire', topic: 'safety', state: 'ok', title: 'Fire service clearance', clause: FIRE_CLAUSE, note: 'Not normally needed at this size. Alarms and extinguishers still are.' });
  if (!d.fire) out.push({ id: 'alarm', topic: 'safety', state: 'fix', title: 'No alarms or extinguishers planned', clause: 'Good practice', practice: true, fix: (x) => ({ ...x, fire: true }) });

  // Water, earthquakes and services
  least('plinth', 'safety', 'Ground floor above the ground', d.plinth, p.plinth, 'm', p.clause, { fix: (x) => ({ ...x, plinth: p.plinth }) });
  if (d.floodDepth > 0) {
    // Maharashtra writes this down (UDCPR 9.1); elsewhere it is simply sound advice.
    const safe = r2(d.floodDepth + 0.45);
    if (!d.stilt) least('flood', 'safety', 'Ground floor above the highest flood', d.plinth, safe, 'm', d.bookId === 'mh' ? 'UDCPR 9.1' : 'Good practice, as in Maharashtra UDCPR 9.1', { practice: d.bookId !== 'mh', fix: (x) => ({ ...x, plinth: safe }) });
    if (d.basement) out.push({ id: 'wetbase', topic: 'safety', state: 'fix', title: 'Basement on a plot that floods', clause: 'Good practice', practice: true, note: 'It is the first place to fill and the hardest to leave.', fix: (x) => ({ ...x, basement: false }) });
  }
  const low = (['B', 'S'] as LevelKey[]).filter((l) => levels.includes(l)).some((l) => d.plans[l].some((r) => r.kind === 'electrical' || r.kind === 'generator'));
  if (low && (d.basement || d.floodDepth > 0)) out.push({ id: 'lowpower', topic: 'safety', state: 'fix', title: 'Electrical room below the ground floor', clause: 'Good practice', practice: true, note: 'One flood would cut the lights, lifts and pumps together.' });
  if (d.zone !== 'II' && !d.frame) out.push({ id: 'frame', topic: 'safety', state: 'fix', title: 'Earthquake-resistant frame', clause: 'IS 1893 and IS 13920', note: 'Your town is in a zone where the frame must be detailed to bend without breaking.', fix: (x) => ({ ...x, frame: true }) });
  else out.push({ id: 'frame', topic: 'safety', state: d.frame ? 'ok' : 'ask', title: 'Earthquake-resistant frame', clause: 'IS 1893 and IS 13920', note: d.frame ? undefined : 'Zone II is the lowest risk. Your structural engineer decides what is needed.' });
  if (d.stilt && d.zone !== 'II') out.push({ id: 'soft', topic: 'safety', state: 'ask', title: 'Open parking floor in an earthquake zone', clause: 'IS 1893', note: 'Buildings on open columns have failed here before. Ask the engineer for shear walls or braced columns.' });
  if (liftNeeded(d)) least('lift', 'services', 'Lift', d.plans[d.stilt || d.floors > 1 ? 'U' : 'G'].filter((r) => r.kind === 'lift').length, 1, '', d.bookId === 'mh' ? 'UDCPR 9.27' : 'Good practice', { practice: d.bookId !== 'mh', fix: suggestAll });
  if (book.rainwater) out.push(plotArea < book.rainwater.value ? { id: 'rain', topic: 'services', state: 'ok', title: 'Rainwater harvesting', clause: book.rainwater.clause, note: 'Not required on a plot this size.' }
    : { id: 'rain', topic: 'services', state: d.rainTank ? 'ok' : 'fix', title: 'Rainwater harvesting', clause: book.rainwater.clause, fix: (x) => ({ ...x, rainTank: true }) });
  else if (!d.rainTank) out.push({ id: 'rain', topic: 'services', state: 'ask', title: 'Rainwater harvesting', clause: book.title, note: 'Required on many plots. Ask for the size limit where you are.' });
  if (!home) out.push({ id: 'ramp', topic: 'services', state: d.ramp ? 'ok' : 'fix', title: 'Step-free entrance', clause: 'National Building Code 2016, Part 3', note: 'A ramp no steeper than 1 in 12.', fix: (x) => ({ ...x, ramp: true }) });
  if (W < 2.5 || D < 2.5) out.unshift({ id: 'none', topic: 'plot', state: 'fix', title: 'No room left to build', clause: 'Layout', practice: true, note: 'The gaps take up the whole plot. Reduce them or choose another plot.' });
  return out;
}

/** Applies every one-tap fix, repeating because one can change what another needs. */
export function fixAll(d: Design): Design {
  let x = d;
  for (let n = 0; n < 8; n++) {
    const next = checkDesign(x).find((c) => c.state === 'fix' && c.fix);
    if (!next) break;
    const after = checkDesign(x).filter((c) => c.state === 'fix' && c.fix).reduce((y, c) => c.fix!(y), x);
    if (JSON.stringify(after) === JSON.stringify(x)) break;
    x = after;
  }
  return x;
}

// ---------------------------------------------------------------------------------------------
// Risk

/** The design as answers to the ordinary assessment. Insurance and income answers already given are kept. */
export function toInput(d: Design, kept: AssessmentInput = BLANK_INPUT): AssessmentInput {
  const low = (['B', 'S'] as LevelKey[]).some((l) => levelsOf(d).includes(l) && d.plans[l].some((r) => r.kind === 'electrical' || r.kind === 'generator'));
  return {
    ...kept, use: d.use,
    building: Math.round((floorArea(d) * d.rate) / 100_000), machinery: d.equipment, stock: d.stock,
    marginPct: profileOf(d.use).trades ? kept.marginPct : 100,
    flood: d.floodLevel, cyclone: windLevel(d.wind), earthquake: quakeLevel(d.zone),
    fire: kept.fire === 'none' ? (d.use === 'factory' || d.use === 'restaurant' || d.use === 'warehouse' ? 'medium' : 'low') : kept.fire,
    power: kept.power === 'none' ? 'low' : kept.power,
    equipmentOnGround: d.basement || low || (!d.stilt && d.plinth + EPS < d.floodDepth + 0.45), waterlogging: !d.drains, weakRoof: !d.roof,
    fireTested: d.fire, quakeSafe: d.frame, backupHours: d.backupHours,
  };
}
/** The same building with nothing done beyond the bare minimum, to show what the protection is worth. */
export const unprotected = (d: Design): Design => ({ ...d, plinth: 0.15, frame: false, roof: false, drains: false, fire: false, backupHours: 0 });

const DEFAULTS: Record<BuildingUse, { floors: number; floorH: number; units: number; equipment: number; stock: number }> = {
  house: { floors: 2, floorH: 3, units: 1, equipment: 6, stock: 8 }, flat: { floors: 1, floorH: 3, units: 1, equipment: 5, stock: 6 }, apartments: { floors: 4, floorH: 3, units: 8, equipment: 25, stock: 3 },
  shop: { floors: 2, floorH: 3.3, units: 1, equipment: 8, stock: 30 }, office: { floors: 3, floorH: 3.4, units: 1, equipment: 30, stock: 3 }, restaurant: { floors: 1, floorH: 3.4, units: 1, equipment: 25, stock: 3 },
  hotel: { floors: 4, floorH: 3.2, units: 1, equipment: 60, stock: 8 }, warehouse: { floors: 1, floorH: 7, units: 1, equipment: 25, stock: 200 }, factory: { floors: 1, floorH: 6, units: 1, equipment: 150, stock: 60 },
  hospital: { floors: 3, floorH: 3.5, units: 1, equipment: 200, stock: 20 }, school: { floors: 3, floorH: 3.4, units: 1, equipment: 25, stock: 4 }, hall: { floors: 1, floorH: 5, units: 1, equipment: 20, stock: 2 },
};
const NO_OWN: OwnRules = { front: 0, rear: 0, side1: 0, side2: 0, far: 0, coverage: 0, height: 0 };

const fitStairs = (d: Design): Design => ({ ...d, stairW: Math.max(d.stairW, bookById(d.bookId).parts.stair(queryOf(d))) });

export interface Start { use: BuildingUse; bookId: string; zone: Zone; zoneFrom: string; wind: number | null; plotW: number; plotD: number; road: number }
/** A first design: the biggest footprint the loaded gaps allow, with a suggested layout. */
export function newDesign(s: Start): Design {
  const v = DEFAULTS[s.use];
  const base: Design = {
    ...s, units: v.units, floors: v.floors, floorH: v.floorH, gaps: { front: 1.5, rear: 1, left: 1, right: 1 },
    plinth: 0.6, stilt: s.use === 'apartments', basement: false, stairW: 1, exits: isHome(s.use) && s.use !== 'apartments' ? 1 : 2, plans: { B: [], S: [], G: [], U: [] },
    floodDepth: 0, floodLevel: 'low', frame: s.zone !== 'II', roof: true, drains: true, fire: true, rainTank: true, ramp: !isHome(s.use), backupHours: 0,
    rate: 20000, equipment: v.equipment, stock: v.stock, own: NO_OWN,
  };
  // Taller can mean wider gaps, so try each number of floors and keep the one that gives the most space.
  let best = fitToRules({ ...base, floors: 1 });
  // A height with no loaded setbacks is a last resort: the draft should be one Nexora can check.
  const room = (x: Design) => (Math.min(buildW(x), buildD(x)) >= 5 ? floorArea(x) : floorArea(x) / 100) * (requiredSetbacks(x) ? 1 : 0.2);
  for (let n = 2; n <= base.floors; n++) { const x = fitToRules({ ...base, floors: n }); if (room(x) > room(best) + 0.5) best = x; }
  // Where side gaps aren't required, a first draft still leaves room for windows if the plot is wide enough.
  if (isHome(s.use) || ['office', 'hotel', 'hospital', 'school'].includes(s.use)) {
    const g = best.gaps, spare = Math.floor((buildW(best) - 5) * 20) / 20;
    const left = Math.max(g.left, Math.min(1, g.left + spare)), right = Math.max(g.right, s.plotW >= 9 ? Math.min(1, g.right + spare - (left - g.left)) : 0);
    best = { ...best, gaps: { ...g, left, right } };
  }
  best = slim(best);
  // A slimmer building may be allowed more floors than the wide one it came from.
  const limits = ['front', 'rear', 'left', 'right', 'far', 'height', 'coverage', 'setbacks'];
  const broken = (x: Design) => checkDesign(x).filter((c) => limits.includes(c.id) && c.state !== 'ok').length;
  for (let n = best.floors + 1; n <= base.floors; n++) { const x = { ...best, floors: n }; if (broken(x) <= broken(best)) best = x; }
  best = suggestAll(fitStairs(best));
  if (s.use === 'apartments') best = { ...best, units: Math.max(1, best.plans.U.filter((x) => x.kind === 'living').length * best.floors) };
  while (best.exits < 4 && (longestWalk(best, best.stilt ? 'S' : 'G') ?? 0) > bookById(best.bookId).parts.travel(best.use)) best = { ...best, exits: best.exits + 1 };
  return best;
}
const coverLimit = (d: Design): number => (bookById(d.bookId).coverage(queryOf(d)) ?? own(d.own.coverage))?.value ?? 100;
/** Pulls the rear wall in, then the sides, until no more of the plot is covered than allowed. */
export function underCoverage(d: Design): Design {
  const limit = (coverLimit(d) / 100) * d.plotW * d.plotD;
  if (footprint(d) <= limit + 0.01) return d;
  const down = (n: number) => Math.floor(n * 20 + 1e-6) / 20;
  const depth = Math.max(5, down(limit / buildW(d)));
  let x = buildD(d) > depth ? { ...d, gaps: { ...d.gaps, rear: r2(d.gaps.rear + buildD(d) - depth) } } : d;
  if (footprint(x) > limit + 0.01) { const cut = buildW(x) - Math.max(3, down(limit / buildD(x))); x = { ...x, gaps: { ...x.gaps, left: r2(x.gaps.left + cut / 2), right: r2(x.gaps.right + cut / 2) } }; }
  return x;
}
/** Deepest room daylight still reaches, for buildings whose rooms open off a corridor. */
const DEEP: Partial<Record<BuildingUse, number>> = { house: 6, flat: 6, apartments: 7.5, office: 8, hotel: 7, hospital: 6.5, school: 7.5 };
/** Keeps a first draft slim enough for daylight, leaving the rest of a big plot open. */
function slim(d: Design): Design {
  const deep = DEEP[d.use];
  if (!deep) return d;
  const most = deep * 2 + programme(d.use, 'U', footprint(d)).corridor, W = buildW(d), D = buildD(d);
  if (Math.min(W, D) <= most) return d;
  return W <= D ? { ...d, gaps: { ...d.gaps, left: r2(d.gaps.left + (W - most) / 2), right: r2(d.gaps.right + (W - most) / 2) } } : { ...d, gaps: { ...d.gaps, rear: r2(d.gaps.rear + D - most) } };
}

/** Moves the walls to the required gaps, sets the stairs, and drops floors that would break a limit. */
export function fitToRules(d: Design): Design {
  let x = d;
  for (let n = 0; n < 6; n++) {
    const s = requiredSetbacks(x)?.value;
    if (s) {
      const up = (v: number) => Math.ceil(v * 20 - 1e-6) / 20;
      const g = { front: up(s.front), rear: up(s.rear), left: up(Math.max(s.side1, s.side2)), right: up(Math.min(s.side1, s.side2)) };
      // A bigger floor can move a building into a stricter class, whose gaps make the floor smaller again.
      // After two rounds the gaps may only grow, so it settles on the stricter answer.
      x = { ...x, gaps: n < 2 ? g : { front: Math.max(g.front, x.gaps.front), rear: Math.max(g.rear, x.gaps.rear), left: Math.max(g.left, x.gaps.left), right: Math.max(g.right, x.gaps.right) } };
    }
    x = underCoverage(x);
    const q = queryOf(x), book = bookById(x.bookId);
    const top = (book.maxHeight(q) ?? own(x.own.height))?.value ?? Infinity, far = (book.far(q) ?? own(x.own.far))?.value ?? Infinity;
    const byHeight = Math.floor((top - x.plinth - (x.stilt ? STILT : 0) + EPS) / x.floorH), byArea = Math.floor((far * x.plotW * x.plotD + EPS) / (footprint(x) || 1));
    x = { ...x, floors: Math.max(1, Math.min(x.floors, byHeight, byArea)), stairW: Math.max(x.stairW, book.parts.stair(q)), plinth: Math.max(x.plinth, book.parts.plinth) };
  }
  return x;
}

// ---------------------------------------------------------------------------------------------
// Saving, and handing over to an architect

const num = (v: unknown, lo: number, hi: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : or);
/** Makes anything read back from storage or a backup file safe to use. */
export function cleanDesign(raw: unknown): Design | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!isUse(r.use)) return null;
  const o = (v: unknown) => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});
  const zone = (['II', 'III', 'IV', 'V'] as const).find((z) => z === r.zone) ?? 'III';
  const base = newDesign({ use: r.use, bookId: typeof r.bookId === 'string' ? bookById(r.bookId).id : 'in', zone, zoneFrom: typeof r.zoneFrom === 'string' ? r.zoneFrom.slice(0, 80) : '', wind: r.wind === null ? null : num(r.wind, 20, 90, 39), plotW: num(r.plotW, 3, 500, 12), plotD: num(r.plotD, 3, 500, 18), road: num(r.road, 1, 100, 9) });
  const g = o(r.gaps), plans = o(r.plans), mine = o(r.own);
  const bool = (k: keyof Design) => (typeof r[k] === 'boolean' ? (r[k] as boolean) : (base[k] as boolean));
  const d: Design = {
    ...base, units: Math.round(num(r.units, 1, 500, base.units)), floors: Math.round(num(r.floors, 1, 60, base.floors)), floorH: num(r.floorH, 2, 20, base.floorH), plinth: num(r.plinth, 0, 6, base.plinth),
    gaps: { front: num(g.front, 0, base.plotD, 0), rear: num(g.rear, 0, base.plotD, 0), left: num(g.left, 0, base.plotW, 0), right: num(g.right, 0, base.plotW, 0) },
    stilt: bool('stilt'), basement: bool('basement'), stairW: num(r.stairW, 0.6, 4, base.stairW), exits: Math.round(num(r.exits, 1, 4, base.exits)), floodDepth: num(r.floodDepth, 0, 10, 0),
    floodLevel: (['none', 'low', 'medium', 'high'] as const).find((l) => l === r.floodLevel) ?? base.floodLevel,
    frame: bool('frame'), roof: bool('roof'), drains: bool('drains'), fire: bool('fire'), rainTank: bool('rainTank'), ramp: bool('ramp'), backupHours: num(r.backupHours, 0, 720, 0),
    rate: num(r.rate, 0, 1_000_000, base.rate), equipment: num(r.equipment, 0, 1e6, base.equipment), stock: num(r.stock, 0, 1e6, base.stock),
    own: { front: num(mine.front, 0, 50, 0), rear: num(mine.rear, 0, 50, 0), side1: num(mine.side1, 0, 50, 0), side2: num(mine.side2, 0, 50, 0), far: num(mine.far, 0, 50, 0), coverage: num(mine.coverage, 0, 100, 0), height: num(mine.height, 0, 500, 0) },
  };
  const rooms = (v: unknown, or: Room[]): Room[] => (!Array.isArray(v) ? or : v.slice(0, 300).map(o).filter((x) => typeof x.kind === 'string' && x.kind in ROOM)
    .map((x, i) => ({ id: typeof x.id === 'string' ? x.id.slice(0, 24) : `x${i}`, kind: x.kind as RoomKind, x: num(x.x, 0, 500, 0), y: num(x.y, 0, 500, 0), w: num(x.w, 0.5, 500, 2), d: num(x.d, 0.5, 500, 2) })));
  return { ...d, plans: { B: rooms(plans.B, base.plans.B), S: rooms(plans.S, base.plans.S), G: rooms(plans.G, base.plans.G), U: rooms(plans.U, base.plans.U) } };
}

/** The site and every floor as a DXF drawing in metres, for opening in CAD. Floors sit side by side. */
export function toDxf(d: Design): string {
  const out: (string | number)[] = [0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 9, '$INSUNITS', 70, 6, 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES'];
  const line = (layer: string, x1: number, y1: number, x2: number, y2: number) => out.push(0, 'LINE', 8, layer, 10, x1.toFixed(3), 20, y1.toFixed(3), 30, 0, 11, x2.toFixed(3), 21, y2.toFixed(3), 31, 0);
  const box = (layer: string, x: number, y: number, bw: number, bd: number) => { line(layer, x, y, x + bw, y); line(layer, x + bw, y, x + bw, y + bd); line(layer, x + bw, y + bd, x, y + bd); line(layer, x, y + bd, x, y); };
  const text = (layer: string, x: number, y: number, size: number, s: string) => out.push(0, 'TEXT', 8, layer, 10, x.toFixed(3), 20, y.toFixed(3), 30, 0, 40, size, 1, s.replace(/[^\x20-\x7e]/g, '?'));
  const W = buildW(d), D = buildD(d);
  // Pages draw y downwards from the rear; CAD draws it upwards, so the front stays at the bottom.
  box('PLOT', 0, 0, d.plotW, d.plotD);
  box('BUILDING', d.gaps.left, d.gaps.front, W, D);
  text('NOTES', 0, -1, 0.4, `SITE  ${d.plotW} x ${d.plotD} m, road ${d.road} m at the front`);
  levelsOf(d).forEach((level, n) => {
    const ox = (n + 1) * (d.plotW + 5);
    box('BUILDING', ox, 0, W, D);
    text('NOTES', ox, -1, 0.4, levelName(d, level).toUpperCase());
    for (const r of d.plans[level]) {
      box('ROOMS', ox + r.x, D - r.y - r.d, r.w, r.d);
      text('LABELS', ox + r.x + 0.15, D - r.y - r.d / 2, 0.2, `${ROOM[r.kind].label} ${r.w.toFixed(2)} x ${r.d.toFixed(2)}`);
    }
  });
  out.push(0, 'ENDSEC', 0, 'EOF');
  return `${out.join('\n')}\n`;
}

/** Permissions and people the owner will need, in the order they usually come. */
export function approvals(d: Design): { id: string; title: string; why: string }[] {
  const q = queryOf(d), book = bookById(d.bookId), built = floorArea(d);
  const list: ({ id: string; title: string; why: string } | false)[] = [
    { id: 'land', title: 'Check the land title and what the plot may be used for', why: 'A plot zoned for another use can’t get permission, however good the design is.' },
    { id: 'team', title: 'Hire a licensed architect and a structural engineer', why: 'Only they can sign the drawings. Take them this brief and the drawing file.' },
    { id: 'soil', title: 'Get a soil test', why: 'It decides the foundation, and it matters more in a flood or earthquake zone.' },
    { id: 'permit', title: 'Apply for building permission', why: 'Your authority checks the signed drawings against its own rules.' },
    needsFireClearance(q, book) && { id: 'fire', title: 'Apply to the fire service for clearance', why: 'A building of this kind and size needs it before work starts and again before opening.' },
    built >= 20000 && { id: 'env', title: 'Apply for environmental clearance', why: 'Projects of 20,000 m² or more of built-up area need it.' },
    q.height > 15 && { id: 'air', title: 'Ask whether the airport height limit applies', why: 'Tall buildings within reach of an airport need the aviation authority’s consent.' },
    d.use === 'restaurant' && { id: 'food', title: 'Get a food licence', why: 'Anyone serving food to the public needs one from FSSAI.' },
    d.use === 'factory' && { id: 'factory', title: 'Ask about factory plan approval and a licence', why: 'The state factories office approves the layout once enough people work there.' },
    d.use === 'hospital' && { id: 'clinic', title: 'Register the hospital with the state', why: 'Registration sets its own rules for beds, staff and waste.' },
    d.use === 'school' && { id: 'school', title: 'Apply for school recognition', why: 'The education department has its own rules for classrooms and playgrounds.' },
    { id: 'occupy', title: 'Get the occupancy certificate before moving in', why: 'Without it, power, water and insurance can be refused.' },
  ];
  return list.filter((x): x is { id: string; title: string; why: string } => x !== false);
}

import type { DependencyEdge } from '@/lib/types';

type Edge = Pick<DependencyEdge, 'from' | 'to' | 'weight'>;

/** Exact chance that each node fails once `start` fails, treating links as independent. Protected nodes never fail. */
export function dominoChances(edges: readonly Edge[], start: string, shielded: readonly string[]): Record<string, number> {
  if (shielded.includes(start)) return {};
  // Keep only links reachable from the start, so the enumeration below stays small.
  const reach = new Set([start]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const e of edges) if (reach.has(e.from) && !reach.has(e.to) && !shielded.includes(e.to)) { reach.add(e.to); grew = true; }
  }
  const live = edges.filter((e) => reach.has(e.from) && reach.has(e.to));
  const out: Record<string, number> = {};
  for (let m = 0; m < 1 << live.length; m++) {
    let p = 1;
    for (let i = 0; i < live.length && p > 0; i++) p *= m & (1 << i) ? live[i].weight : 1 - live[i].weight;
    if (p === 0) continue;
    const hit = new Set([start]);
    for (let grew = true; grew; ) {
      grew = false;
      for (let i = 0; i < live.length; i++) if (m & (1 << i) && hit.has(live[i].from) && !hit.has(live[i].to)) { hit.add(live[i].to); grew = true; }
    }
    hit.forEach((id) => { out[id] = (out[id] ?? 0) + p; });
  }
  return out;
}

/** Longest distance of each node from any root: the row it is drawn on. */
export function dominoRows(ids: readonly string[], edges: readonly Edge[]): string[][] {
  const depth: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
  ids.forEach(() => edges.forEach((e) => { depth[e.to] = Math.max(depth[e.to], depth[e.from] + 1); }));
  const rows: string[][] = [];
  ids.forEach((id) => { (rows[depth[id]] ??= []).push(id); });
  return rows;
}

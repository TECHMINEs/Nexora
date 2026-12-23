'use client';

import type { JSX } from 'react';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { EXAMPLE_INPUT, sanitizeInput, type AssessmentInput } from './engines/assessment';
import type { ActionItem, ActionStatus } from './engines/actions';
import { exampleFor } from './engines/examples';
import { isHome, type BuildingUse } from './engines/uses';
import { cleanDesign, type Design } from './engines/design';
import type { ClimateSummary } from './engines/climate';

export interface Place { name: string; region: string; lat: number; lon: number }
export interface BuildingRecord {
  id: string; isExample: boolean; input: AssessmentInput; place: Place | null; climate: ClimateSummary | null;
  actions: ActionItem[]; planDone: string[]; contacts: string[];
  /** Set when the building is still on paper. */
  design: Design | null;
}
// Still called `factories` in storage and backups, so files saved by earlier versions keep opening.
interface Saved { activeId: string; factories: BuildingRecord[] }

const KEY = 'nexora-own-v2';
export const MAX_BUILDINGS = 20;
const NIGHT: BuildingUse[] = ['factory', 'hospital', 'hotel', 'warehouse'];
/** Who to list on the plan. The four places are fixed, so changing the kind of building keeps what was typed. */
export const contactRoles = (use: BuildingUse): string[] => (isHome(use)
  ? ['Head of the household', 'Family or neighbour nearby', 'Electrician', 'Insurer']
  : ['Person in charge', NIGHT.includes(use) ? 'Night shift lead' : 'Second in charge', 'Electrician', 'Insurer']);

export const newId = (): string => Math.random().toString(36).slice(2, 10);
export const isoDay = (d = new Date()): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const blankBuilding = (id = newId()): BuildingRecord => ({
  id, isExample: true, input: exampleFor('house'), place: null, climate: null, actions: [], planDone: [], contacts: ['', '', '', ''], design: null,
});

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : {});
const str = (v: unknown, max = 120): string => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const day = (v: unknown): string => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Keeps only the known answers named in a saved before/after patch, each made safe. */
function patchOf(v: unknown): Partial<AssessmentInput> {
  const clean = sanitizeInput(v) as unknown as Raw;
  return Object.fromEntries(Object.keys(obj(v)).filter((k) => k in clean).map((k) => [k, clean[k]])) as Partial<AssessmentInput>;
}

function cleanRecord(v: unknown): BuildingRecord {
  const r = obj(v), p = obj(r.place), c = obj(r.climate), wet = obj(c.wettest), wind = obj(c.windiest);
  const contacts = list(r.contacts);
  return {
    id: str(r.id, 40) || newId(), isExample: r.isExample === true, input: sanitizeInput(r.input),
    place: str(p.name) && Math.abs(num(p.lat)) <= 90 && Math.abs(num(p.lon)) <= 180 ? { name: str(p.name), region: str(p.region), lat: num(p.lat), lon: num(p.lon) } : null,
    climate: day(c.from) && day(wet.date) && day(wind.date) ? {
      from: day(c.from), to: day(c.to), heavyDays: num(c.heavyDays), veryHeavyDays: num(c.veryHeavyDays),
      wettest: { date: day(wet.date), mm: num(wet.mm) }, windiest: { date: day(wind.date), kmh: num(wind.kmh) },
    } : null,
    actions: list(r.actions).slice(0, 200).map((x) => {
      const a = obj(x);
      return {
        id: str(a.id, 40) || newId(), fixId: str(a.fixId, 40) || null, title: str(a.title), owner: str(a.owner, 80), due: day(a.due),
        cost: Math.max(0, num(a.cost)), status: (['todo', 'doing', 'done'] as const).find((s) => s === a.status) ?? ('todo' as ActionStatus),
        doneOn: day(a.doneOn), saved: num(a.saved),
        savedOn: (['flood', 'cyclone', 'earthquake', 'power', 'fire'] as const).find((h) => h === a.savedOn) ?? ('' as const), before: patchOf(a.before), after: patchOf(a.after),
      };
    }),
    planDone: list(r.planDone).filter((x): x is string => typeof x === 'string').slice(0, 200),
    contacts: [0, 1, 2, 3].map((i) => str(contacts[i], 80)),
    design: cleanDesign(r.design),
  };
}

export function parseSaved(text: string | null): Saved | null {
  try {
    const raw = obj(JSON.parse(text ?? 'null'));
    const factories = list(raw.factories).slice(0, MAX_BUILDINGS).map(cleanRecord);
    if (factories.length === 0) return null;
    return { activeId: factories.some((f) => f.id === raw.activeId) ? String(raw.activeId) : factories[0].id, factories };
  } catch { return null; }
}

/** Brings over answers saved by earlier versions of the site. */
function migrate(): Saved | null {
  const read = (k: string) => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') as unknown; } catch { return null; } };
  const answers = read('nexora-assessment-v1');
  const plan = obj(read('nexora-plan-v1'));
  if (!answers && !Object.keys(plan).length) return null;
  const f = cleanRecord({ id: 'first', isExample: !answers, input: answers ?? EXAMPLE_INPUT, planDone: plan.done, contacts: plan.contacts });
  return { activeId: f.id, factories: [f] };
}

interface BuildingApi {
  /** False until saved data has been read, so pages can avoid flashing the example. */
  ready: boolean; saveFailed: boolean; site: BuildingRecord; sites: BuildingRecord[];
  update: (change: (f: BuildingRecord) => BuildingRecord) => void;
  setInput: (patch: Partial<AssessmentInput>) => void;
  select: (id: string) => void;
  add: (f: BuildingRecord) => void;
  remove: (id: string) => void;
  replaceAll: (s: Saved | null) => void;
  exportText: () => string;
}
const Ctx = createContext<BuildingApi | null>(null);
const fresh = (): Saved => ({ activeId: 'first', factories: [blankBuilding('first')] });

export function BuildingProvider({ children }: { children: React.ReactNode }): JSX.Element {
  const [saved, setSaved] = useState<Saved>(fresh);
  const [ready, setReady] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    try {
      const s = parseSaved(localStorage.getItem(KEY)) ?? migrate();
      if (s) setSaved(s);
    } catch {}
    setReady(true);
    // Keep other open tabs in step, so an old tab can't overwrite newer answers.
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY || e.key === null) setSaved(parseSaved(e.key ? e.newValue : null) ?? fresh());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(saved)); setSaveFailed(false); } catch { setSaveFailed(true); }
  }, [ready, saved]);

  const update = useCallback((change: (f: BuildingRecord) => BuildingRecord) => {
    setSaved((s) => ({ ...s, factories: s.factories.map((f) => (f.id === s.activeId ? change(f) : f)) }));
  }, []);

  const api = useMemo<BuildingApi>(() => ({
    ready, saveFailed, sites: saved.factories, site: saved.factories.find((f) => f.id === saved.activeId) ?? saved.factories[0], update,
    setInput: (patch) => update((f) => ({ ...f, isExample: false, input: { ...f.input, ...patch } })),
    select: (id) => setSaved((s) => ({ ...s, activeId: id })),
    add: (f) => setSaved((s) => (s.factories.length >= MAX_BUILDINGS ? s : { activeId: f.id, factories: [...s.factories, f] })),
    remove: (id) => setSaved((s) => {
      const factories = s.factories.filter((f) => f.id !== id);
      return factories.length ? { activeId: id === s.activeId ? factories[0].id : s.activeId, factories } : fresh();
    }),
    replaceAll: (s) => setSaved(s ?? fresh()),
    exportText: () => JSON.stringify(saved, null, 2),
  }), [ready, saveFailed, saved, update]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useBuilding(): BuildingApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useBuilding needs BuildingProvider');
  return v;
}

export function saveFile(name: string, type: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

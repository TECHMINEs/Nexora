'use client';

import type { JSX } from 'react';
import React, { useEffect, useMemo, useState } from 'react';
import { Shield } from 'lucide-react';
import { byFacility, dependencyEdges, dependencyNodes } from '@/data';
import { dominoChances, dominoRows } from '@/lib/engines/domino';
import { useTr } from '@/lib/i18n';

const LABEL: Record<string, string> = {
  'h-rain': 'Heavy rain', 'h-cyclone': 'Cyclone', 'i-road': 'Road floods', 'u-grid': 'Power cut', 'a-mcc-wet': 'Panel gets wet', 'a-roof': 'Roof fails',
  's-supplier': 'Supplies stop', 'p-cnc': 'Machines stop', 'f-revenue': 'Earnings lost',
  'h-toxic': 'Bad storage', 'h-cyclone-b': 'Cyclone', 'h-fire': 'Fire', 'u-grid-b': 'Power cut', 'a-chiller': 'Cooling fails', 'a-tank': 'Tank overheats',
  'p-release': 'Gas leaks', 'i-road-b': 'Road blocked', 'p-plant': 'Plant shuts', 'c-community': 'Neighbours at risk', 'f-revenue-b': 'Earnings lost',
};
const PLANTS = [
  { id: 'fac-wb-metal', name: 'Metal factory', goal: 'p-cnc' },
  { id: 'fac-vz-polymer', name: 'Chemical plant', goal: 'p-plant' },
] as const;
// Sideways nudges (percent) so no line passes behind a box it isn't linked to
const X: Record<string, number> = { 's-supplier': 12.5, 'u-grid-b': 62, 'a-chiller': 62, 'i-road-b': 86 };
const ROW = 104;
const MAX_SHIELDS = 2;

export default function DominoPage(): JSX.Element {
  const tr = useTr();
  const [plant, setPlant] = useState<(typeof PLANTS)[number]>(PLANTS[0]);
  const [mode, setMode] = useState<'break' | 'shield'>('break');
  const [start, setStart] = useState<string | null>(null);
  const [shields, setShields] = useState<string[]>([]);
  const [step, setStep] = useState(0);

  const { nodes, edges, rows, pos } = useMemo(() => {
    const ns = byFacility(dependencyNodes, plant.id);
    const es = byFacility(dependencyEdges, plant.id);
    const rs = dominoRows(ns.map((n) => n.id), es);
    const p: Record<string, { x: number; y: number }> = {};
    rs.forEach((r, i) => r.forEach((id, k) => { p[id] = { x: X[id] ?? ((k + 0.5) / r.length) * 100, y: i * ROW + 40 }; }));
    return { nodes: ns, edges: es, rows: rs, pos: p };
  }, [plant]);

  const chance = useMemo(() => (start ? dominoChances(edges, start, shields) : {}), [edges, start, shields]);
  const bare = useMemo(() => (start ? dominoChances(edges, start, []) : {}), [edges, start]);
  // Fewest links from the start: the wave in which each box falls
  const wave = useMemo(() => {
    const w: Record<string, number> = start && chance[start] ? { [start]: 0 } : {};
    for (let i = 0; i < nodes.length; i++) edges.forEach((e) => { if (w[e.from] === i && w[e.to] === undefined && chance[e.to]) w[e.to] = i + 1; });
    return w;
  }, [start, chance, edges, nodes]);
  const last = Math.max(0, ...Object.values(wave));

  useEffect(() => {
    if (!start || step >= last) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const id = setTimeout(() => setStep((s) => (still ? last : s + 1)), still ? 0 : 650);
    return () => clearTimeout(id);
  }, [start, step, last]);

  const down = (id: string) => wave[id] !== undefined && wave[id] <= step;
  const pick = (id: string) => {
    if (mode === 'break') {
      if (shields.includes(id)) return;
      setStart(id);
      setStep(0);
    } else if (shields.includes(id)) setShields((p) => p.filter((x) => x !== id));
    else if (shields.length < MAX_SHIELDS && id !== start) setShields((p) => [...p, id]);
  };
  const reset = () => { setStart(null); setShields([]); setStep(0); setMode('break'); };

  const pct = (v = 0) => `${Math.round(v * 100)}%`;
  const now = chance[plant.goal] ?? 0;
  const was = bare[plant.goal] ?? 0;
  const message = !start
    ? tr('Tap any box to break it.')
    : step < last
      ? tr('The damage is spreading…')
      : start === plant.goal || !was
        ? tr('That is the end of the line. Try something higher up.')
        : shields.length > 0 && now < was
          ? tr('Your shields cut the chance of a shutdown from {a} to {b}.', { a: pct(was), b: pct(now) })
          : tr('Chance of a shutdown: {a}. Now switch to Protect and shield two boxes.', { a: pct(now) });

  const tab = (on: boolean) => `min-h-11 px-4 text-sm font-bold ${on ? 'bg-brand-500 text-black' : 'bg-black text-dim hover:text-white'}`;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">{tr('How one failure spreads')}</h1>
        <p className="mt-2 text-base text-body">{tr('Break one thing and watch what falls with it. Then stop it with two shields.')}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <div className="flex border border-line" role="group" aria-label={tr('Building')}>
          {PLANTS.map((p) => <button key={p.id} type="button" aria-pressed={plant.id === p.id} className={tab(plant.id === p.id)} onClick={() => { setPlant(p); reset(); }}>{tr(p.name)}</button>)}
        </div>
        <div className="flex border border-line" role="group" aria-label={tr('What a tap does')}>
          <button type="button" aria-pressed={mode === 'break'} className={tab(mode === 'break')} onClick={() => setMode('break')}>{tr('Break')}</button>
          <button type="button" aria-pressed={mode === 'shield'} className={tab(mode === 'shield')} onClick={() => setMode('shield')}>{tr('Protect')} ({MAX_SHIELDS - shields.length})</button>
        </div>
        <button type="button" className="min-h-11 border border-stroke px-4 text-sm font-bold text-white hover:border-white" onClick={reset}>{tr('Start again')}</button>
      </div>
      <p className="min-h-14 font-display text-xl font-bold text-white" aria-live="polite">{message}</p>

      <div className="relative border border-line bg-card" style={{ height: rows.length * ROW }}>
        <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 100 ${rows.length * ROW}`} preserveAspectRatio="none" aria-hidden>
          {edges.map((e) => {
            const a = pos[e.from], b = pos[e.to], mid = (a.y + b.y) / 2;
            const hot = down(e.from) && down(e.to);
            return <path key={e.from + e.to} d={`M${a.x} ${a.y}C${a.x} ${mid} ${b.x} ${mid} ${b.x} ${b.y}`} fill="none" vectorEffect="non-scaling-stroke"
              stroke={hot ? 'rgb(var(--k-red))' : 'rgb(var(--k-stroke))'} strokeWidth={hot ? 1.5 + e.weight * 4 : 1.5} style={{ transition: 'stroke .3s, stroke-width .3s' }} />;
          })}
        </svg>
        {nodes.map((n) => {
          const isDown = down(n.id), shield = shields.includes(n.id);
          return (
            <button key={n.id} type="button" onClick={() => pick(n.id)}
              aria-label={`${tr(LABEL[n.id] ?? n.label)}${shield ? `, ${tr('protected')}` : isDown ? `, ${pct(chance[n.id])}` : ''}`}
              style={{ left: `${pos[n.id].x}%`, top: pos[n.id].y }}
              className={`absolute flex min-h-14 w-[23%] max-w-40 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center border-2 px-1 py-1 text-center text-xs font-bold leading-tight transition-all duration-300 motion-reduce:transition-none sm:text-sm ${shield ? 'border-white bg-white text-black' : isDown ? `border-brand-500 bg-brand-500 text-black ${n.id === start ? '' : 'sm:rotate-3'}` : 'border-stroke bg-black text-white hover:border-white'}`}>
              <span>{tr(LABEL[n.id] ?? n.label)}</span>
              {shield ? <Shield className="mt-0.5 h-4 w-4" aria-hidden /> : isDown && n.id !== start && <span className="mt-0.5 font-mono">{pct(chance[n.id])}</span>}
            </button>
          );
        })}
      </div>
      <p className="text-sm text-dim">{tr('Percentages show how likely each box is to fail. They are illustrative.')}</p>
    </div>
  );
}

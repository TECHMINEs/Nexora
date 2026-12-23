'use client';

import type { JSX } from 'react';
import React, { useRef, useState } from 'react';
import { RotateCcw, RotateCw } from 'lucide-react';
import { buildD, buildW, heightOf, WINDOW_GAP, type Design, type LevelKey } from '@/lib/engines/design';
import { STILT } from '@/lib/rules';
import { useTr } from '@/lib/i18n';
import { useUnits } from '@/lib/units';

type P = [number, number, number];
const FACE = ['var(--w-rear)', 'var(--w-right)', 'var(--w-front)', 'var(--w-left)'];

/** The building as a solid you can turn. With `open`, the roof comes off to show that floor's rooms. */
export function Building3D({ design: d, open = null, label = true }: { design: Design; open?: LevelKey | null; label?: boolean }): JSX.Element {
  const tr = useTr();
  const { len } = useUnits();
  const [turn, setTurn] = useState(35);
  const drag = useRef<{ x: number; turn: number } | null>(null);
  const W = buildW(d), D = buildD(d), { gaps: g } = d;
  const rad = (turn * Math.PI) / 180, cos = Math.cos(rad), sin = Math.sin(rad);
  const cx = d.plotW / 2, cy = d.plotD / 2;
  const flat = ([x, y]: P | number[]) => [(x - cx) * cos - (y - cy) * sin, (x - cx) * sin + (y - cy) * cos];
  const pt = (p: P) => { const [a, b] = flat(p); return `${a.toFixed(2)},${(b * 0.5 - p[2] * 0.87).toFixed(2)}`; };
  const poly = (ps: P[], fill: string, stroke = 'var(--w-line)', sw = 0.05, extra: React.SVGProps<SVGPolygonElement> = {}) => <polygon points={ps.map(pt).join(' ')} fill={fill} stroke={stroke} strokeWidth={sw * unit} strokeLinejoin="round" {...extra} />;
  const span = Math.hypot(d.plotW, d.plotD), unit = span / 26;

  const base = d.plinth + (d.stilt ? STILT : 0);
  const cut = open === 'U' ? (d.stilt ? 0 : 1) : open === 'G' ? 0 : null;
  const floors = cut === null ? d.floors : cut;
  const top = base + floors * d.floorH;
  const X0 = g.left, X1 = g.left + W, Y0 = g.rear, Y1 = g.rear + D;
  // Corners run rear-left, rear-right, front-right, front-left; side i joins corner i to the next one.
  const corner: [number, number][] = [[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]];
  const normal = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const seen = normal.map(([nx, ny]) => nx * sin + ny * cos > 0.001);
  const box = (key: string, c: [number, number][], z0: number, z1: number, tone: (i: number) => string, lid: string | null, stroke = 'var(--w-line)') => (
    <g key={key}>
      {c.map((a, i) => { const b = c[(i + 1) % 4]; return seen[i] ? <React.Fragment key={i}>{poly([[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]], tone(i), stroke)}</React.Fragment> : null; })}
      {lid && poly(c.map(([x, y]) => [x, y, z1] as P), lid, stroke)}
    </g>
  );
  const windows = (z: number, n: number) => corner.map((a, i) => {
    // No windows on a wall that stands on the boundary.
    if (!seen[i] || [g.rear, g.right, g.front, g.left][i] < WINDOW_GAP - 0.01) return null;
    const b = corner[(i + 1) % 4], long = Math.hypot(b[0] - a[0], b[1] - a[1]), count = Math.max(1, Math.floor(long / 2.6));
    const lo = z + Math.min(0.9, d.floorH * 0.3), hi = z + Math.min(d.floorH - 0.4, 2.2 + (d.floorH > 5 ? d.floorH - 3 : 0));
    return Array.from({ length: count }, (_, k) => {
      const at = (t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const p = at((k + 0.22) / count), q = at((k + 0.78) / count);
      const door = i === 2 && n === 0 && !d.stilt && k === Math.floor(count / 2);
      return <React.Fragment key={`${i}-${k}`}>{poly([[...p, door ? z : lo], [...q, door ? z : lo], [...q, hi], [...p, hi]], door ? 'rgb(var(--k-red))' : 'var(--w-glass)', 'none', 0, { opacity: door ? 1 : 0.82 })}</React.Fragment>;
    });
  });
  const water = d.floodDepth;
  const wet = !d.stilt && water > d.plinth + 0.01;
  const rooms = cut === null || !open ? [] : [...d.plans[open]].sort((a, b) => flat([a.x + a.w / 2, a.y + a.d / 2])[1] - flat([b.x + b.w / 2, b.y + b.d / 2])[1]);
  const h = heightOf(d);
  const view = { w: span * 1.12, up: Math.max(h, 3) * 0.87 + span * 0.28, down: span * 0.33 };

  return (
    <div>
      <svg viewBox={`${-view.w / 2} ${-view.up} ${view.w} ${view.up + view.down}`} className="block max-h-[52dvh] w-full cursor-grab touch-pan-y select-none active:cursor-grabbing" role="img" aria-label={tr('Your building in 3D: {n} floors, {h} tall', { n: d.floors, h: len(h) })}
        onPointerDown={(e) => { drag.current = { x: e.clientX, turn }; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { if (drag.current) setTurn((drag.current.turn - (e.clientX - drag.current.x) * 0.6 + 720) % 360); }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
        {poly([[0, 0, 0], [d.plotW, 0, 0], [d.plotW, d.plotD, 0], [0, d.plotD, 0]], 'var(--w-ground)', 'var(--w-edge)', 0.07)}
        {poly([[0, d.plotD, 0], [d.plotW, d.plotD, 0], [d.plotW, d.plotD + Math.min(d.road, span * 0.12), 0], [0, d.plotD + Math.min(d.road, span * 0.12), 0]], 'var(--w-road)', 'none', 0)}
        {water > 0 && poly([[0, 0, 0], [d.plotW, 0, 0], [d.plotW, d.plotD, 0], [0, d.plotD, 0]], wet ? 'rgb(var(--k-red) / 0.22)' : 'var(--w-water)', 'none', 0)}
        {d.plinth > 0 && box('plinth', corner, 0, d.plinth, () => 'var(--w-plinth)', 'var(--w-plinth-top)')}
        {d.stilt && corner.concat([[(X0 + X1) / 2, Y0], [(X0 + X1) / 2, Y1], [X0, (Y0 + Y1) / 2], [X1, (Y0 + Y1) / 2]] as [number, number][])
          .sort((a, b) => flat([...a])[1] - flat([...b])[1])
          .map(([x, y], i) => { const s = Math.max(0.15, span / 120); return <React.Fragment key={i}>{box(`c${i}`, [[x - s, y - s], [x + s, y - s], [x + s, y + s], [x - s, y + s]], d.plinth, base, (k) => FACE[k], null)}</React.Fragment>; })}
        {Array.from({ length: floors }, (_, n) => (
          <g key={n}>
            {box(`f${n}`, corner, base + n * d.floorH, base + (n + 1) * d.floorH, (i) => FACE[i], n === floors - 1 ? 'var(--w-roof)' : null)}
            {windows(base + n * d.floorH, n)}
          </g>
        ))}
        {rooms.length > 0 && poly(corner.map(([x, y]) => [x, y, top] as P), 'var(--w-slab)', 'var(--w-edge)', 0.08)}
        {rooms.map((r) => {
          const x = X0 + r.x, y = Y0 + r.y, c: [number, number][] = [[x, y], [x + r.w, y], [x + r.w, y + r.d], [x, y + r.d]];
          const wall = Math.min(1.1, d.floorH * 0.35), core = r.kind === 'stair' || r.kind === 'lift';
          return <g key={r.id}>{poly(c.map(([a, b]) => [a, b, top + 0.02] as P), core ? 'rgb(var(--k-red))' : r.kind === 'corridor' ? 'var(--w-corridor)' : 'var(--w-room)', 'none', 0, { opacity: core ? 0.75 : 1 })}
            {r.kind !== 'corridor' && c.map((a, i) => { const b = c[(i + 1) % 4]; return <React.Fragment key={i}>{poly([[a[0], a[1], top], [b[0], b[1], top], [b[0], b[1], top + wall], [a[0], a[1], top + wall]], seen[i] ? 'var(--w-wall-a)' : 'var(--w-wall-b)', 'var(--w-wall-line)', 0.03)}</React.Fragment>; })}</g>;
        })}
        {water > 0 && corner.map((a, i) => { const b = corner[(i + 1) % 4]; return seen[i] && !d.stilt ? <React.Fragment key={i}>{poly([[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], water], [a[0], a[1], water]], wet ? 'rgb(var(--k-red) / 0.5)' : 'var(--w-water-face)', wet ? 'rgb(var(--k-red))' : 'var(--w-water-line)', 0.06)}</React.Fragment> : null; })}
      </svg>
      <div className="no-print flex items-center justify-between gap-3 border-t border-line pt-2">
        <button type="button" className="flex h-11 w-11 items-center justify-center text-body hover:text-white" aria-label={tr('Turn left')} onClick={() => setTurn((t) => (t + 330) % 360)}><RotateCcw className="h-4 w-4" aria-hidden /></button>
        {label && <p className="text-center text-sm text-body">{tr(d.floors === 1 ? 'One floor, {h} tall' : '{n} floors, {h} tall', { n: d.floors, h: len(h) })}{water > 0 && <span className={wet ? 'font-bold text-brand-500' : ''}>. {tr(wet ? 'Floodwater gets in' : 'Floodwater stays out')}</span>}</p>}
        <button type="button" className="flex h-11 w-11 items-center justify-center text-body hover:text-white" aria-label={tr('Turn right')} onClick={() => setTurn((t) => (t + 30) % 360)}><RotateCw className="h-4 w-4" aria-hidden /></button>
      </div>
    </div>
  );
}

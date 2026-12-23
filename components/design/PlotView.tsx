'use client';

import type { JSX } from 'react';
import React, { useRef } from 'react';
import { buildD, buildW, refit, requiredSetbacks, sideNeeds, type Design, type Gaps } from '@/lib/engines/design';
import { useTr } from '@/lib/i18n';
import { useUnits } from '@/lib/units';

type Grip = keyof Gaps | 'move';
const MIN = 2.5;
const snap = (n: number) => Math.round(n * 20) / 20;

/** The plot from above. Drag a wall to change its gap, or the building to move it. */
export function PlotView({ design: d, onChange }: { design: Design; onChange: (d: Design) => void }): JSX.Element {
  const tr = useTr();
  const { len } = useUnits();
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ grip: Grip; x: number; y: number; from: Design } | null>(null);
  const W = buildW(d), D = buildD(d), { gaps: g } = d;
  const need = requiredSetbacks(d)?.value;
  const side = need && sideNeeds(need, g);
  const pad = Math.max(d.plotW, d.plotD) * 0.09, roadH = pad * 1.6, f = Math.max(d.plotW, d.plotD) / 26;

  const at = (e: React.PointerEvent) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse()); return [p.x, p.y]; };
  const start = (grip: Grip) => (e: React.PointerEvent) => { const [x, y] = at(e); drag.current = { grip, x, y, from: d }; (e.target as Element).setPointerCapture(e.pointerId); };
  const shift = (from: Design, grip: Grip, dx: number, dy: number): Design => {
    const a = from.gaps, w = buildW(from), h = buildD(from);
    const lim = (n: number, hi: number) => snap(Math.min(Math.max(0, hi), Math.max(0, n)));
    if (grip === 'move') { const left = lim(a.left + dx, from.plotW - w), rear = lim(a.rear + dy, from.plotD - h); return { ...from, gaps: { left, right: snap(from.plotW - w - left), rear, front: snap(from.plotD - h - rear) } }; }
    const next = { left: () => ({ left: lim(a.left + dx, from.plotW - a.right - MIN) }), right: () => ({ right: lim(a.right - dx, from.plotW - a.left - MIN) }), rear: () => ({ rear: lim(a.rear + dy, from.plotD - a.front - MIN) }), front: () => ({ front: lim(a.front - dy, from.plotD - a.rear - MIN) }) }[grip]();
    return refit(from, { ...from, gaps: { ...a, ...next } });
  };
  const move = (e: React.PointerEvent) => { const s = drag.current; if (!s) return; const [x, y] = at(e); onChange(shift(s.from, s.grip, x - s.x, y - s.y)); };
  const end = () => { drag.current = null; };
  const keys = (grip: Grip) => (e: React.KeyboardEvent) => {
    const k = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
    if (k) { e.preventDefault(); onChange(shift(d, grip, k[0], k[1])); }
  };
  const bad = { front: !!need && g.front + 0.011 < need.front, rear: !!need && g.rear + 0.011 < need.rear, left: !!side && g.left + 0.011 < side.left, right: !!side && g.right + 0.011 < side.right };
  const wall = (grip: keyof Gaps, x1: number, y1: number, x2: number, y2: number, label: string) => (
    <g key={grip}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={bad[grip] ? 'rgb(var(--k-red))' : 'rgb(var(--k-fg))'} strokeWidth={f * 0.16} />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={f * 1.5} tabIndex={0} role="slider" aria-label={tr(label)} aria-valuenow={g[grip]} aria-valuemin={0} aria-valuetext={len(g[grip])}
        className={`touch-none outline-none focus-visible:[stroke:rgb(var(--k-red)/0.35)] ${grip === 'left' || grip === 'right' ? 'cursor-ew-resize' : 'cursor-ns-resize'}`} onPointerDown={start(grip)} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onKeyDown={keys(grip)} />
    </g>
  );
  const note = (key: string, x: number, y: number, m: number, red: boolean, anchor: 'start' | 'middle' | 'end' = 'middle') => (m < 0.05 ? null : <text key={key} x={x} y={y} textAnchor={anchor} fontSize={f * 0.85} fill={red ? 'rgb(var(--k-red))' : 'rgb(var(--k-body))'} className="pointer-events-none tabular-nums">{len(m)}</text>);

  // Each gap is measured the way a drawing sheet does it: a thin line with a tick at both ends.
  const measure = (key: string, x1: number, y1: number, x2: number, y2: number, red: boolean) => {
    const t = f * 0.28;
    if (Math.hypot(x2 - x1, y2 - y1) < f * 0.4) return null;
    return <path key={key} d={`M${x1} ${y1}L${x2} ${y2}M${x1 - t} ${y1 + t}l${t * 2} ${-t * 2}M${x2 - t} ${y2 + t}l${t * 2} ${-t * 2}`} fill="none" stroke={red ? 'rgb(var(--k-red))' : 'rgb(var(--k-dim))'} strokeWidth={f * 0.07} className="pointer-events-none" />;
  };
  const mx = g.left + W / 2, my = g.rear + D * 0.42;

  return (
    <figure>
      <svg ref={svg} viewBox={`${-pad * 2} ${-pad} ${d.plotW + pad * 4} ${d.plotD + pad * 1.4 + roadH}`} className="block max-h-[70dvh] w-full select-none border border-line bg-black" role="group" aria-label={tr('Your plot from above')}>
        <rect x={0} y={0} width={d.plotW} height={d.plotD} fill="rgb(var(--k-panel))" stroke="rgb(var(--k-dim))" strokeWidth={f * 0.08} />
        <rect x={-pad * 2} y={d.plotD + pad * 0.4} width={d.plotW + pad * 4} height={roadH} fill="var(--w-road)" />
        <line x1={-pad * 2} x2={d.plotW + pad * 2} y1={d.plotD + pad * 0.4 + roadH / 2} y2={d.plotD + pad * 0.4 + roadH / 2} stroke="rgb(var(--k-stroke))" strokeWidth={f * 0.1} strokeDasharray={`${f} ${f}`} />
        <text x={d.plotW / 2} y={d.plotD + pad * 0.4 + roadH * 0.36} textAnchor="middle" fontSize={f * 0.85} fill="rgb(var(--k-dim))">{tr('Road, {w}', { w: len(d.road) })}</text>
        <rect x={g.left} y={g.rear} width={W} height={D} fill="var(--p-mass)" className="cursor-move touch-none" onPointerDown={start('move')} onPointerMove={move} onPointerUp={end} onPointerCancel={end} />
        <text x={g.left + W / 2} y={g.rear + D / 2} textAnchor="middle" fontSize={f} fontWeight="700" fill="rgb(var(--k-fg))" className="pointer-events-none">{len(W)} × {len(D)}</text>
        {need && side && d.plotW - side.left - side.right > 0 && d.plotD - need.front - need.rear > 0 && (
          <rect x={side.left} y={need.rear} width={d.plotW - side.left - side.right} height={d.plotD - need.front - need.rear} fill="none" stroke="rgb(var(--k-red))" strokeWidth={f * 0.09} strokeDasharray={`${f * 0.5} ${f * 0.35}`} className="pointer-events-none" />
        )}
        {wall('left', g.left, g.rear, g.left, g.rear + D, 'Left wall')}
        {wall('right', g.left + W, g.rear, g.left + W, g.rear + D, 'Right wall')}
        {wall('rear', g.left, g.rear, g.left + W, g.rear, 'Rear wall')}
        {wall('front', g.left, g.rear + D, g.left + W, g.rear + D, 'Front wall')}
        {measure('mf', mx, g.rear + D, mx, d.plotD, bad.front)}{measure('mr', mx, 0, mx, g.rear, bad.rear)}
        {measure('ml', 0, my, g.left, my, bad.left)}{measure('mt', g.left + W, my, d.plotW, my, bad.right)}
        {note('f', mx + f * 0.7, g.rear + D + g.front / 2 + f * 0.3, g.front, bad.front, 'start')}
        {note('r', mx + f * 0.7, g.rear / 2 + f * 0.3, g.rear, bad.rear, 'start')}
        {note('l', -f * 0.4, my + f * 0.3, g.left, bad.left, 'end')}
        {note('t', d.plotW + f * 0.4, my + f * 0.3, g.right, bad.right, 'start')}
      </svg>
      <figcaption className="mt-2 text-sm text-dim">{tr(need ? 'Drag a wall to change its gap, or drag the building to move it. The dashed red line is the closest the rules allow.' : 'Drag a wall to change its gap, or drag the building to move it.')}</figcaption>
    </figure>
  );
}

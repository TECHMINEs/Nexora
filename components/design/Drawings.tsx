'use client';

import type { JSX } from 'react';
import React from 'react';
import { buildD, buildW, doors, levelName, levelsOf, ROOM, type Design } from '@/lib/engines/design';
import { useTr } from '@/lib/i18n';
import { useUnits } from '@/lib/units';

/** Every floor, still, for the brief and for paper. */
export function Drawings({ design: d }: { design: Design }): JSX.Element {
  const tr = useTr();
  const { len } = useUnits();
  const W = buildW(d), D = buildD(d), f = Math.max(W, D) / 30;
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {levelsOf(d).map((l) => (
        <figure key={l} className="break-inside-avoid">
          <figcaption className="mb-2 text-base font-medium text-white">{tr(levelName(d, l))}, {len(W)} × {len(D)}</figcaption>
          <svg viewBox={`${-f} ${-f} ${W + f * 2} ${D + f * 2}`} role="img" aria-label={tr(levelName(d, l))} className="plan-print block max-h-[26rem] w-full border border-line bg-black">
            {d.plans[l].map((r) => {
              const name = tr(ROOM[r.kind].label), tall = r.d > r.w * 1.4, run = tall ? r.d : r.w, rise = tall ? r.w : r.d, size = Math.min(f, run / (name.length * 0.58), rise * 0.5);
              return (
                <g key={r.id}>
                  <rect x={r.x} y={r.y} width={r.w} height={r.d} fill={r.kind === 'corridor' ? 'var(--p-corridor)' : r.kind === 'stair' || r.kind === 'lift' ? 'var(--p-core)' : 'var(--p-room)'} stroke="var(--p-line)" strokeWidth={f * 0.08} />
                  {size > f * 0.42 && <text transform={`translate(${r.x + r.w / 2} ${r.y + r.d / 2})${tall ? ' rotate(-90)' : ''}`} y={size * 0.35} textAnchor="middle" fontSize={size} fill="rgb(var(--k-fg))" style={{ fill: 'rgb(var(--k-fg))' }}>{name}</text>}
                </g>
              );
            })}
            <rect x={0} y={0} width={W} height={D} fill="none" stroke="rgb(var(--k-fg))" strokeWidth={f * 0.25} />
            {(l === 'G' || l === 'S') && doors(d).map(([x, y], i) => <path key={i} d={`M${x - f * 0.8} ${y}h${f * 1.6}`} transform={i > 1 ? `rotate(90 ${x} ${y})` : undefined} stroke="rgb(var(--k-red))" strokeWidth={f * 0.45} />)}
          </svg>
        </figure>
      ))}
    </div>
  );
}

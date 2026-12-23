'use client';

import type { JSX } from 'react';
import { useTr } from '@/lib/i18n';
import React, { useEffect, useId, useState } from 'react';
import { Input } from '@/components/ui/input';
import type { ExposureLevel } from '@/lib/engines/assessment';

export function NumberField({ label, unit, value: raw, max, scale = 1, onChange: report }: {
  label: string; unit: string; value: number; max?: number;
  /** Shown figure for each stored one, such as 100000 to type rupees and store lakh. */
  scale?: number; onChange: (v: number) => void;
}): JSX.Element {
  const value = Math.round(raw * scale * 100) / 100;
  const onChange = (v: number) => report(v / scale);
  const tr = useTr();
  const id = useId();
  const [text, setText] = useState(value === 0 ? '' : String(value));

  // Follow outside changes (example, clear, saved answers) without disturbing half-typed text like "0.".
  useEffect(() => {
    setText((t) => ((Number(t) || 0) === value ? t : value === 0 ? '' : String(value)));
  }, [value]);

  return (
    <div className="flex h-full min-w-0 flex-col justify-end">
      <label htmlFor={id} className="block text-sm font-medium text-body">{tr(label)}</label>
      <div className="relative mt-1.5">
        <Input
          id={id} type="number" inputMode="decimal" min={0} max={max} step="any" placeholder="0" value={text}
          className="h-11 bg-black pr-20 text-base"
          onChange={(e) => {
            setText(e.target.value);
            const n = Number(e.target.value);
            onChange(Number.isFinite(n) ? Math.min(max ?? 10_000_000, Math.max(0, n)) : 0);
          }}
          onBlur={() => setText(value === 0 ? '' : String(value))}
        />
        <span className="pointer-events-none absolute inset-y-0 right-8 flex items-center text-sm text-dim">{tr(unit)}</span>
      </div>
    </div>
  );
}

const LEVELS: { id: ExposureLevel; label: string }[] = [
  { id: 'none', label: 'None' }, { id: 'low', label: 'Low' }, { id: 'medium', label: 'Medium' }, { id: 'high', label: 'High' },
];

export function LevelField({ label, value, onChange }: {
  label: string; value: ExposureLevel; onChange: (v: ExposureLevel) => void;
}): JSX.Element {
  const tr = useTr();
  const name = useId();
  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-medium text-body">{tr(label)}</legend>
      <div className="mt-1.5 grid grid-cols-[1fr_1fr_1.35fr_1fr] border border-line">
        {LEVELS.map((l) => (
          <label key={l.id} className={`flex min-h-11 cursor-pointer items-center justify-center text-sm font-medium has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-white ${value === l.id ? 'bg-brand-500 text-black' : 'bg-black text-dim hover:text-white'}`}>
            <input type="radio" name={name} className="sr-only" checked={value === l.id} onChange={() => onChange(l.id)} />
            {tr(l.label)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function CheckField({ label, value, onChange }: {
  label: string; value: boolean; onChange: (v: boolean) => void;
}): JSX.Element {
  const tr = useTr();
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 border border-line bg-black px-3 py-2 text-sm text-body hover:border-stroke">
      <input type="checkbox" className="h-4 w-4 shrink-0 accent-brand-500" checked={value} onChange={(e) => onChange(e.target.checked)} />
      {tr(label)}
    </label>
  );
}

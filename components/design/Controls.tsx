'use client';

import type { JSX } from 'react';
import React, { useEffect, useId, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useTr } from '@/lib/i18n';
import { useUnits, type Unit } from '@/lib/units';

/** A length, typed in metres or feet and stored in metres once it makes sense. */
export function LengthField({ label, value, min = 0, max = 500, hint, onChange }: { label: string; value: number; min?: number; max?: number; hint?: string; onChange: (m: number) => void }): JSX.Element {
  const tr = useTr();
  const { show, read, short, unit } = useUnits();
  const id = useId();
  const [text, setText] = useState(String(show(value)));
  useEffect(() => { setText((t) => (Math.abs(read(Number(t)) - value) < 0.006 && t !== '' ? t : String(show(value)))); }, [value, unit]); // eslint-disable-line react-hooks/exhaustive-deps
  const ok = text !== '' && read(Number(text)) >= min - 0.001 && read(Number(text)) <= max + 0.001;
  return (
    <div className={`min-w-0 ${hint ? '' : 'flex h-full flex-col justify-end'}`}>
      <label htmlFor={id} className="block text-sm font-medium text-body">{tr(label)}</label>
      <div className="relative mt-1.5">
        <Input id={id} type="number" inputMode="decimal" step="any" value={text} aria-invalid={!ok} aria-describedby={`${id}h`} className={`h-11 bg-black pr-14 text-base ${ok ? '' : 'border-brand-500'}`}
          onChange={(e) => { setText(e.target.value); const m = read(Number(e.target.value)); if (e.target.value !== '' && m >= min - 0.001 && m <= max + 0.001) onChange(Math.min(max, Math.max(min, m))); }}
          onBlur={() => setText(String(show(value)))} />
        <span className="pointer-events-none absolute inset-y-0 right-8 flex items-center text-sm text-dim">{short}</span>
      </div>
      <p id={`${id}h`} className="mt-1 text-sm text-dim">{!ok ? tr('Between {a} and {b}', { a: show(min), b: show(max) }) : hint ? tr(hint) : null}</p>
    </div>
  );
}

export function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }): JSX.Element {
  const tr = useTr();
  const btn = 'flex h-11 w-11 items-center justify-center text-white hover:bg-panel-2 disabled:opacity-30';
  return (
    <div role="group" aria-label={tr(label)}>
      <p className="text-sm font-medium text-body">{tr(label)}</p>
      <div className="mt-1.5 inline-flex items-center border border-line bg-black">
        <button type="button" className={btn} disabled={value <= min} aria-label={tr('Fewer')} onClick={() => onChange(value - 1)}><Minus className="h-4 w-4" aria-hidden /></button>
        <output className="w-12 text-center font-display text-lg font-bold tabular-nums text-white">{value}</output>
        <button type="button" className={btn} disabled={value >= max} aria-label={tr('More')} onClick={() => onChange(value + 1)}><Plus className="h-4 w-4" aria-hidden /></button>
      </div>
    </div>
  );
}

export function Toggle({ label, detail, value, onChange, side }: { label: string; detail?: string; value: boolean; onChange: (v: boolean) => void; side?: React.ReactNode }): JSX.Element {
  const tr = useTr();
  return (
    <label className={`flex min-h-11 cursor-pointer items-start gap-3 border bg-black p-3 ${value ? 'border-white' : 'border-line hover:border-stroke'}`}>
      <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-brand-500" checked={value} onChange={(e) => onChange(e.target.checked)} />
      <span className="min-w-0 flex-1"><span className="block text-base font-medium text-white">{tr(label)}</span>{detail && <span className="block text-sm text-dim">{tr(detail)}</span>}</span>
      {side && <span className="shrink-0 text-right">{side}</span>}
    </label>
  );
}

export function UnitSwitch(): JSX.Element {
  const tr = useTr();
  const { unit, setUnit } = useUnits();
  return (
    <div className="inline-grid grid-cols-2 border border-line" role="group" aria-label={tr('Units')}>
      {(['m', 'ft'] as Unit[]).map((u) => <button key={u} type="button" aria-pressed={unit === u} onClick={() => setUnit(u)} className={`min-h-10 px-4 text-sm font-bold ${unit === u ? 'bg-white text-black' : 'bg-black text-dim hover:text-white'}`}>{tr(u === 'm' ? 'Metres' : 'Feet')}</button>)}
    </div>
  );
}

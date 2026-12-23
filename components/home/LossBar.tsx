'use client';

import type { JSX } from 'react';
import { useTr } from '@/lib/i18n';
import React from 'react';
import { formatINR } from '@/lib/format';

/** One loss as a bar: white is insured, red is what the business would pay itself. */
export function LossBar({ label, insured, uninsured, max }: {
  label: string; insured: number; uninsured: number; max: number;
}): JSX.Element {
  const tr = useTr();
  const w = (v: number) => `${max > 0 ? (v / max) * 100 : 0}%`;
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <span className="text-sm text-body">{tr(label)}</span>
        <span className="font-display text-lg font-bold tabular-nums text-white">{formatINR(insured + uninsured)}</span>
      </div>
      <div className="mt-1.5 flex h-5 bg-panel-2" aria-hidden>
        <div className="print-fill bg-brand-500 transition-[width] duration-500 motion-reduce:transition-none" style={{ width: w(uninsured) }} />
        <div className="print-fill bg-gap-protected transition-[width] duration-500 motion-reduce:transition-none" style={{ width: w(insured) }} />
      </div>
      <p className="mt-1 text-xs text-dim">
        {tr('{a} uninsured, {b} insured', { a: formatINR(uninsured), b: formatINR(insured) })}
      </p>
    </div>
  );
}

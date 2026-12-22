'use client';

import React from 'react';
import { checkPolicy, type AssessmentInput } from '@/lib/engines/assessment';
import { formatINR } from '@/lib/format';
import { useTr } from '@/lib/i18n';

const NAME = { building: 'Building', machinery: 'Machinery', stock: 'Stock' } as const;
const KIND = {
  sookshma: 'Your building, machines and stock total {t}, so the standard policy for a site this size is Bharat Sookshma Udyam Suraksha (up to ₹5 crore).',
  laghu: 'Your building, machines and stock total {t}, so the standard policy for a site this size is Bharat Laghu Udyam Suraksha (₹5 crore to ₹50 crore).',
  large: 'Your building, machines and stock total {t}, which is above the ₹50 crore limit of the standard small-business policies.',
} as const;

/** Which standard policy fits, and whether each item is insured for enough. */
export function PolicyCheck({ input }: { input: AssessmentInput }): JSX.Element | null {
  const tr = useTr();
  const p = checkPolicy(input);
  if (p.total <= 0) return null;
  const rows = p.items.filter((x) => x.value > 0);
  const short = rows.some((x) => x.insured > 0 && x.payShare < 1);
  return (
    <section className="break-inside-avoid border border-line bg-card p-5 sm:p-6">
      <h2 className="font-display text-lg font-bold text-white">{tr('Is your insurance enough?')}</h2>
      <p className="mt-2 text-base text-body">{tr(KIND[p.kind], { t: formatINR(p.total * 100_000) })}</p>
      <table className="mt-4 w-full text-sm">
        <thead><tr className="border-b border-line text-left text-dim"><th className="py-2 pr-2 font-medium">{tr('Item')}</th><th className="py-2 pr-2 text-right font-medium">{tr('Worth')}</th><th className="py-2 pr-2 text-right font-medium">{tr('Insured')}</th><th className="py-2 text-right font-medium">{tr('Share of a claim paid')}</th></tr></thead>
        <tbody>
          {rows.map((x) => (
            <tr key={x.item} className="border-b border-line text-body">
              <th scope="row" className="py-2 pr-2 text-left font-medium text-white">{tr(NAME[x.item])}</th>
              <td className="whitespace-nowrap py-2 pr-2 text-right tabular-nums">{formatINR(x.value * 100_000)}</td>
              <td className="whitespace-nowrap py-2 pr-2 text-right tabular-nums">{formatINR(x.insured * 100_000)}</td>
              <td className={`py-2 text-right font-bold tabular-nums ${x.payShare < 1 ? 'text-brand-500' : 'text-band-low'}`}>{x.insured === 0 ? tr('Not insured') : `${Math.round(x.payShare * 100)}%`}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-sm text-dim">
        {short ? tr('An item insured for much less than it is worth has every claim cut in the same proportion, even a small one.') : tr('Nothing here would be cut for being insured too low.')}{' '}
        {tr(p.kind === 'large' ? 'Assumes no allowance for underinsurance. Check your own policy wording.' : 'These policies overlook a shortfall of up to 15%. Check your own policy wording.')}
      </p>
    </section>
  );
}

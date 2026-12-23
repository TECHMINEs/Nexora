'use client';

import type { JSX } from 'react';
import React from 'react';
import { Check as Tick, HelpCircle, X } from 'lucide-react';
import type { Check, CheckTopic, Design } from '@/lib/engines/design';
import { useTr } from '@/lib/i18n';
import { useUnits } from '@/lib/units';

const TOPIC: Record<CheckTopic, string> = { plot: 'On the plot', inside: 'Inside', safety: 'Safety', services: 'Services' };

export function useAmount(): (c: Check, n: number) => string {
  const tr = useTr();
  const { len, area } = useUnits();
  return (c, n) => (c.unit === 'm' ? len(n) : c.unit === 'm2' ? area(n) : c.unit === '%' ? `${n.toFixed(0)}%` : c.unit === 'x' ? tr('{n} times the plot', { n: Number(n.toFixed(2)) }) : String(n));
}

export function CheckRow({ check: c, onFix }: { check: Check; onFix?: (c: Check) => void }): JSX.Element {
  const tr = useTr();
  const amount = useAmount();
  const params = c.params && Object.fromEntries(Object.entries(c.params).map(([k, v]) => [k, typeof v === 'string' ? tr(v) : v]));
  const Icon = c.state === 'ok' ? Tick : c.state === 'fix' ? X : HelpCircle;
  return (
    <li className="flex break-inside-avoid items-start gap-3 py-3">
      <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center border ${c.state === 'ok' ? 'border-band-low text-band-low' : c.state === 'fix' ? 'border-brand-500 bg-brand-500 text-black' : 'border-stroke text-white'}`}><Icon className="h-4 w-4" aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <p className="text-base font-medium text-white"><span className="sr-only">{tr(c.state === 'ok' ? 'Meets the rule' : c.state === 'fix' ? 'To fix' : 'To ask')}: </span>{tr(c.title, params)}</p>
        {c.have !== undefined && (c.need === undefined ? <p className="text-sm text-body">{tr('Rooms: {n}', { n: c.have })}</p> : (
          <p className="text-sm text-body">{tr('Yours: {a}.', { a: amount(c, c.have) })} {c.need > 0 || c.most ? tr(c.most ? 'At most {b}.' : 'At least {b}.', { b: amount(c, c.need) }) : tr('No minimum.')}</p>
        ))}
        {c.note && <p className="text-sm text-body">{tr(c.note)}</p>}
        <p className="text-sm text-dim">{c.practice && c.clause === 'Good practice' ? tr('Good practice, not a rule') : c.clause === 'Layout' || c.clause === 'Your own figures' ? tr(c.clause) : c.clause}</p>
      </div>
      {c.state === 'fix' && c.fix && onFix && <button type="button" className="no-print min-h-10 shrink-0 border border-brand-500 px-4 text-sm font-bold text-brand-500 hover:bg-brand-500 hover:text-black" onClick={() => onFix(c)}>{tr('Fix')}</button>}
    </li>
  );
}

export function CheckGroups({ checks, onFix }: { checks: Check[]; onFix?: (c: Check) => void }): JSX.Element {
  const tr = useTr();
  const rank = { fix: 0, ask: 1, ok: 2 } as const;
  return (
    <div className="grid gap-x-8 gap-y-6 lg:grid-cols-2">
      {(Object.keys(TOPIC) as CheckTopic[]).map((t) => {
        const list = checks.filter((c) => c.topic === t).sort((a, b) => rank[a.state] - rank[b.state]);
        return list.length === 0 ? null : (
          <section key={t}>
            <h3 className="border-b border-line pb-2 font-display text-base font-bold text-white">{tr(TOPIC[t])}</h3>
            <ul className="divide-y divide-line">{list.map((c) => <CheckRow key={c.id} check={c} onFix={onFix} />)}</ul>
          </section>
        );
      })}
    </div>
  );
}

export function Tally({ checks }: { checks: Check[]; design?: Design }): JSX.Element {
  const tr = useTr();
  const n = (s: Check['state']) => checks.filter((c) => c.state === s).length;
  return (
    <dl className="grid grid-cols-3 border border-line text-center">
      {([['fix', 'To fix', 'text-brand-500'], ['ask', 'To ask', 'text-white'], ['ok', 'Fine', 'text-band-low']] as const).map(([s, l, c], i) => (
        <div key={s} className={`px-2 py-3 ${i ? 'border-l border-line' : ''}`}><dd className={`font-display text-2xl font-bold tabular-nums ${n(s) || s !== 'fix' ? c : 'text-band-low'}`}>{n(s)}</dd><dt className="text-sm text-body">{tr(l)}</dt></div>
      ))}
    </dl>
  );
}

'use client';

import type { JSX } from 'react';
import React, { useMemo } from 'react';
import { Printer } from 'lucide-react';
import { PolicyCheck } from '@/components/assess/PolicyCheck';
import { StartFirst } from '@/components/shell/StartFirst';
import { assess, biggestBill } from '@/lib/engines/assessment';
import { profileOf } from '@/lib/engines/uses';
import { progress } from '@/lib/engines/actions';
import { contactRoles, isoDay, useBuilding } from '@/lib/buildings';
import { formatDay, formatINR } from '@/lib/format';
import { useTr } from '@/lib/i18n';

const STATUS = { todo: 'To do', doing: 'Doing', done: 'Done' } as const;
const TH = 'py-2 pr-3 text-left font-medium text-dim';
const TD = 'py-2 pr-3 align-top';
// Loss less the uninsured part, so a narrow phone can leave it out. Print always has it.
const WIDE = 'hidden sm:table-cell print:table-cell';

function Part({ title, children }: { title: string; children: React.ReactNode }): JSX.Element {
  return <section className="break-inside-avoid border border-line bg-card p-5 sm:p-6"><h2 className="font-display text-lg font-bold text-white">{title}</h2><div className="mt-3 overflow-x-auto">{children}</div></section>;
}

export default function ReportPage(): JSX.Element {
  const tr = useTr();
  const { ready, site } = useBuilding();
  const { input, place, climate, actions, contacts } = site;
  const result = useMemo(() => assess(input), [input]);
  const moved = useMemo(() => progress({ input, actions }), [input, actions]);

  if (!ready) return <div className="min-h-[60vh]" />;
  if (site.isExample || result.outcomes.length === 0) return <StartFirst title="Your report" body="Check your building and everything comes together here: losses, insurance, actions and contacts, ready to print for your bank, insurer or team." />;

  const worst = result.outcomes[0];
  const bill = biggestBill(result.outcomes);
  const people = contactRoles(input.use).map((r, i) => [r, contacts[i]]).filter(([, v]) => v);
  const next = result.fixes.filter((f) => !actions.some((a) => a.fixId === f.id)).slice(0, 3);
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">{input.name || tr('My building')}</h1>
          <p className="mt-1 text-base text-body">{tr(profileOf(input.use).label)}. {tr('Disaster readiness report')}, {formatDay(isoDay())}{place && `. ${place.name}${place.region ? `, ${place.region}` : ''}`}</p>
        </div>
        <button type="button" className="no-print tm-btn tm-btn--solid" onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" aria-hidden />{tr('Print or save PDF')}</button>
      </header>

      <Part title={tr('In short')}>
        <p className="text-base text-body">
          {tr('The costliest event is {h}: about {a}, with {b} not insured and about {n} days shut.', { h: tr(worst.label).toLowerCase(), a: formatINR(worst.loss), b: formatINR(worst.uninsured), n: worst.downtimeDays.toFixed(1) })}{' '}
          {bill && tr('Your own biggest bill would be after: {h}, {a}.', { h: tr(bill.label).toLowerCase(), a: formatINR(bill.uninsured) })}{' '}
          {moved.before > moved.now && tr('Finished fixes have cut the most you would pay yourself from {a} to {b}.', { a: formatINR(moved.before), b: formatINR(moved.now) })}
        </p>
      </Part>

      <Part title={tr('Loss by event')}>
        <table className="w-full text-sm text-body">
          <thead><tr className="border-b border-line">{['Event', 'Loss', 'Not insured', 'Days shut', 'Insured'].map((h) => <th key={h} className={`${TH} ${h === 'Insured' ? WIDE : ''}`}>{tr(h)}</th>)}</tr></thead>
          <tbody>{result.outcomes.map((o) => (
            <tr key={o.hazard} className="border-b border-line tabular-nums"><th scope="row" className={`${TD} text-left font-medium text-white`}>{tr(o.label)}</th><td className={TD}>{formatINR(o.loss)}</td><td className={`${TD} font-bold text-white`}>{formatINR(o.uninsured)}</td><td className={TD}>{o.downtimeDays.toFixed(1)}</td><td className={`${TD} ${WIDE}`}>{formatINR(o.insured)}</td></tr>
          ))}</tbody>
        </table>
      </Part>

      <PolicyCheck input={input} />

      <Part title={tr('Keeping people safe')}>
        <ul className="space-y-1.5 text-base text-body">
          {profileOf(input.use).safety.map((s) => { const ok = input.safety.includes(s.id); return <li key={s.id}><strong className={ok ? 'text-white' : 'text-brand-500'}>{tr(ok ? 'In place' : 'To do')}:</strong> {tr(ok ? s.ask : s.job)}</li>; })}
        </ul>
      </Part>

      <Part title={tr('Actions')}>
        {actions.length === 0 ? <p className="text-base text-body">{tr('Nothing on the action list yet.')}</p> : (
          <table className="w-full min-w-[34rem] text-sm text-body">
            <thead><tr className="border-b border-line">{['Action', 'Who', 'By when', 'Cost', 'Status'].map((h) => <th key={h} className={TH}>{tr(h)}</th>)}</tr></thead>
            <tbody>{actions.map((a) => (
              <tr key={a.id} className="border-b border-line"><th scope="row" className={`${TD} text-left font-medium text-white`}>{tr(a.title)}</th><td className={TD}>{a.owner || '–'}</td><td className={TD}>{a.due ? formatDay(a.due) : '–'}</td><td className={TD}>{a.cost ? formatINR(a.cost * 100_000) : '–'}</td><td className={TD}>{tr(STATUS[a.status])}</td></tr>
            ))}</tbody>
          </table>
        )}
        {next.length > 0 && (
          <><p className="mt-4 text-sm font-medium text-white">{tr('Worth adding next')}</p>
            <ul className="mt-1 space-y-1 text-sm text-body">{next.map((f) => <li key={f.id}>{tr(f.title)}: {tr('would save up to {a}', { a: formatINR(Math.max(f.lossCut, f.uninsuredCut)) })}</li>)}</ul></>
        )}
      </Part>

      {climate && place && (
        <Part title={tr('Weather history for {t}', { t: place.name })}>
          <p className="text-sm text-body">{tr('Since 1996: wettest day {a} mm on {b}, strongest gust {c} km/h on {d}, and {n} days of heavy rain. Area estimate from Open-Meteo.', { a: climate.wettest.mm.toFixed(0), b: formatDay(climate.wettest.date), c: climate.windiest.kmh.toFixed(0), d: formatDay(climate.windiest.date), n: climate.heavyDays })}</p>
        </Part>
      )}

      <Part title={tr('Contacts')}>
        <dl className="grid gap-x-8 gap-y-2 text-sm text-body sm:grid-cols-2">
          {people.map(([r, v]) => <div key={r} className="flex justify-between gap-4 border-b border-line py-1"><dt>{tr(r)}</dt><dd className="text-right text-white">{v}</dd></div>)}
          {[['Any emergency', '112'], ['Fire', '101'], ['Ambulance', '108'], ['Disaster helpline', '1078']].map(([r, v]) => <div key={r} className="flex justify-between gap-4 border-b border-line py-1"><dt>{tr(r)}</dt><dd className="font-bold text-white">{v}</dd></div>)}
        </dl>
      </Part>
      <p className="text-sm leading-relaxed text-dim">{tr('A planning estimate built on simplified, uncalibrated damage assumptions. It is not a forecast, and it is not insurance advice. Check your policy with a licensed adviser.')}</p>
    </div>
  );
}

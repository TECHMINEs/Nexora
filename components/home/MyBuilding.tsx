'use client';

import type { JSX } from 'react';
import React, { useMemo } from 'react';
import Link from 'next/link';
import { checkDesign } from '@/lib/engines/design';
import { profileOf } from '@/lib/engines/uses';
import { assess, biggestBill } from '@/lib/engines/assessment';
import { isLate, progress } from '@/lib/engines/actions';
import { isoDay, useBuilding } from '@/lib/buildings';
import { useForecast, worstOf } from '@/lib/forecast';
import { formatDay, formatINR } from '@/lib/format';
import { useTr } from '@/lib/i18n';

/** Home for a visitor who has entered a site: where it stands and what to do next. */
export function MyBuilding(): JSX.Element {
  const tr = useTr();
  const { site, sites } = useBuilding();
  const { input, actions, place, design } = site;
  const toFix = useMemo(() => (design ? checkDesign(design).filter((c) => c.state === 'fix').length : 0), [design]);
  const result = useMemo(() => assess(input), [input]);
  const moved = useMemo(() => progress({ input, actions }), [input, actions]);
  const { days, failed } = useForecast(place);
  const today = isoDay();

  const worst = result.outcomes[0];
  const bill = biggestBill(result.outcomes);
  const open = actions.filter((a) => a.status !== 'done');
  const late = open.filter((a) => isLate(a, today)).length;
  const due = open.filter((a) => a.due).sort((a, b) => a.due.localeCompare(b.due))[0] ?? open[0];
  const suggestion = result.fixes.find((f) => !actions.some((a) => a.fixId === f.id));
  const card = 'flex flex-col border border-line bg-card p-5';
  const go = 'mt-auto inline-flex min-h-11 items-center pt-3 font-bold text-brand-500 underline';

  return (
    <section className="space-y-6 py-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-4xl font-bold text-white">{input.name || tr(profileOf(input.use).label)}</h1>
        {sites.filter((s) => !s.isExample).length > 1 && <Link href="/data" className="inline-flex min-h-11 items-center text-sm font-bold text-body underline hover:text-white">{tr('Switch building')}</Link>}
      </div>
      {design && (
        <div className="flex flex-wrap items-center justify-between gap-4 border border-line bg-card p-5">
          <p className="text-base text-body"><strong className="font-display text-lg text-white">{tr('Still being designed.')}</strong> {toFix === 0 ? tr('Nothing breaks a loaded rule.') : tr(toFix === 1 ? 'One thing to fix' : '{n} things to fix', { n: toFix })}</p>
          <Link href="/design" className="tm-btn tm-btn--solid">{tr('Open the design')}</Link>
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className={`${card} !border-brand-500`}>
          <h2 className="text-base text-body">{tr('Costliest event')}</h2>
          {worst && worst.loss > 0 ? (
            <>
              <p className="mt-1 font-display text-3xl font-bold tabular-nums text-white">{formatINR(worst.loss)}</p>
              <p className="mt-1 text-base text-body">{tr('{h}, with {b} not insured.', { h: tr(worst.label), b: formatINR(worst.uninsured) })}</p>
              {bill && <p className="mt-1 text-base font-medium text-white">{tr('Your own biggest bill would be after: {h}, {a}.', { h: tr(bill.label).toLowerCase(), a: formatINR(bill.uninsured) })}</p>}
              {moved.before > moved.now && <p className="mt-1 text-sm text-dim">{tr('Was {a} before your fixes', { a: formatINR(moved.before) })}</p>}
            </>
          ) : <p className="mt-1 text-base text-white">{tr('Finish the assessment to see this.')}</p>}
          <Link href="/assess" className={go}>{tr('Open the assessment')}</Link>
        </div>
        <div className={card}>
          <h2 className="text-base text-body">{tr('Next action')}</h2>
          {due ? (
            <>
              <p className="mt-1 font-display text-xl font-bold text-white">{tr(due.title)}</p>
              <p className="mt-1 text-base text-body">{[due.owner, due.due && formatDay(due.due)].filter(Boolean).join(', ') || tr('No owner or date yet')}</p>
              <p className={`mt-1 text-sm ${late ? 'font-bold text-brand-500' : 'text-dim'}`}>{tr('{n} open', { n: open.length })}{late > 0 && `, ${tr('{n} overdue', { n: late })}`}</p>
            </>
          ) : suggestion ? (
            <p className="mt-1 text-base text-white">{tr(suggestion.title)}: {tr('would save up to {a}', { a: formatINR(Math.max(suggestion.lossCut, suggestion.uninsuredCut)) })}</p>
          ) : <p className="mt-1 text-base text-white">{tr('Nothing left to do. Check again when something changes.')}</p>}
          <Link href="/actions" className={go}>{tr('Open the action list')}</Link>
        </div>
        <div className={card}>
          <h2 className="text-base text-body">{place ? tr('This week in {t}', { t: place.name }) : tr('This week’s weather')}</h2>
          <p className="mt-1 text-base text-body" aria-live="polite">
            {!place ? tr('Set your town to see its forecast here.') : failed ? tr('The forecast didn’t load.') : !days ? tr('Loading the forecast…') : (
              <><strong className="block font-display text-3xl text-white">{tr(worstOf(days))}</strong>{tr('Up to {a} mm of rain in a day and {b} km/h gusts.', { a: Math.max(...days.map((d) => d.rain)).toFixed(0), b: Math.max(...days.map((d) => d.wind)).toFixed(0) })}</>
            )}
          </p>
          <Link href="/weather" className={go}>{tr(place ? 'Open the weather watch' : 'Set your town')}</Link>
        </div>
      </div>
    </section>
  );
}

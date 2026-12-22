'use client';

import { useTr } from '@/lib/i18n';
import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { FileText, Link2 } from 'lucide-react';
import { ClimatePanel } from '@/components/assess/ClimatePanel';
import { PolicyCheck } from '@/components/assess/PolicyCheck';
import { blankFactory, MAX_FACTORIES, newId, useFactory } from '@/lib/factory';
import { newAction } from '@/lib/engines/actions';
import { CheckField, LevelField, NumberField } from '@/components/assess/Fields';
import { BandBadge } from '@/components/common/BandBadge';
import { LossBar } from '@/components/home/LossBar';
import { Input } from '@/components/ui/input';
import { assess, bestPlan, BLANK_INPUT, EXAMPLE_INPUT, HAZARD_LABEL, sanitizeInput, type AssessmentInput } from '@/lib/engines/assessment';
import { formatINR } from '@/lib/format';

const PARTS = [
  ['physical', 'Building and machines'], ['inventory', 'Stock'], ['bi', 'Lost earnings'],
  ['extraExpense', 'Extra running costs'], ['recovery', 'Clean-up and restart'], ['supplyChain', 'Supplier delays'],
] as const;

function Group({ title, children }: { title: string; children: React.ReactNode }): JSX.Element {
  const tr = useTr();
  return (
    <section className="border border-line bg-card p-5">
      <h2 className="font-display text-lg font-bold text-white">{tr(title)}</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export default function AssessPage(): JSX.Element {
  const tr = useTr();
  const { ready, factory, factories, update, setInput, add, select } = useFactory();
  const { input, isExample } = factory;
  const [costs, setCosts] = useState<Record<string, number>>({});
  const [budget, setBudget] = useState(0);
  const [planNote, setPlanNote] = useState('');
  const [note, setNote] = useState('');
  const [applied, setApplied] = useState<string[]>([]);

  useEffect(() => { setApplied([]); setCosts({}); setPlanNote(''); setNote(''); }, [factory.id]);

  // Shared answers travel after the #, which browsers never send to the server. They open as a separate factory.
  useEffect(() => {
    if (!ready || !window.location.hash.startsWith('#a=')) return;
    const text = window.location.hash.slice(3);
    window.history.replaceState(null, '', window.location.pathname);
    try {
      const shared = sanitizeInput(JSON.parse(decodeURIComponent(text)));
      const same = factories.find((f) => !f.isExample && JSON.stringify(f.input) === JSON.stringify(shared));
      if (same) select(same.id);
      else if (factories.length >= MAX_FACTORIES) window.alert(tr('You already have {n} factories. Delete one to open this link.', { n: MAX_FACTORIES }));
      else if (factories.length === 1 && isExample) update((f) => ({ ...f, isExample: false, input: shared }));
      else add({ ...blankFactory(newId()), isExample: false, input: shared });
    } catch { window.alert(tr('That shared link is damaged, so nothing was opened.')); }
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const now = useMemo(() => assess(input), [input]);
  const active = now.fixes.filter((f) => applied.includes(f.id));
  const then = useMemo(
    () => assess(Object.assign({}, input, ...now.fixes.filter((f) => applied.includes(f.id)).map((f) => f.patch))),
    [input, now, applied],
  );

  const set = <K extends keyof AssessmentInput>(key: K) => (value: AssessmentInput[K]) => {
    setPlanNote('');
    setNote('');
    setInput({ [key]: value });
  };
  const num = (key: keyof AssessmentInput & string, label: string, unit: string, max?: number) => (
    <NumberField label={label} unit={unit} max={max} value={input[key] as number} onChange={set(key) as (v: number) => void} />
  );
  const start = (next: AssessmentInput, example: boolean) => {
    if (!isExample && !window.confirm(tr('Replace the answers you have entered?'))) return;
    update((f) => ({ ...f, input: next, isExample: example }));
    setApplied([]);
    setCosts({});
    setPlanNote('');
  };

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}#a=${encodeURIComponent(JSON.stringify(input))}`;
    try {
      await navigator.clipboard.writeText(url);
      setNote(tr('Link copied. Anyone with it can see your figures.'));
    } catch {
      window.prompt(tr('Copy this link. Anyone with it can see your figures.'), url);
    }
  };
  const plan = () => {
    const ids = bestPlan(input, now.fixes, costs, budget);
    setApplied(ids);
    const spend = ids.reduce((s, id) => s + costs[id], 0);
    setNote('');
    setPlanNote(ids.length ? tr('The best plan is ticked above. It costs ₹{s} lakh.', { s: spend }) : tr('No priced fix fits that budget.'));
  };

  const listed = new Set(factory.actions.map((a) => a.fixId));
  const toAdd = active.filter((f) => !listed.has(f.id));
  const addActions = () => {
    update((f) => ({ ...f, actions: [...f.actions, ...toAdd.map((x) => ({ ...newAction(newId(), x.title, x.id), cost: costs[x.id] ?? 0 }))] }));
    setApplied([]);
  };

  const worst = now.outcomes[0];
  const worstThen = then.outcomes[0];
  const max = Math.max(1, ...now.outcomes.map((o) => o.loss));
  const hasLoss = !!worst && worst.loss > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">{input.name && !isExample ? input.name : tr('Assess your factory')}</h1>
          <p className="mt-2 max-w-2xl text-base text-body">
            {tr(isExample ? 'These are example figures. Change any of them, or clear the form and enter your own.' : 'Results update as you type, and your answers are saved in this browser.')} <Link href="/methodology" className="underline hover:text-white">{tr('How the model works')}</Link>
          </p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <button type="button" onClick={() => start(BLANK_INPUT, false)} className="min-h-11 border border-stroke px-4 text-sm font-bold text-white hover:border-white">{tr('Clear form')}</button>
          {!isExample && factory.actions.length === 0 && <button type="button" onClick={() => start(EXAMPLE_INPUT, true)} className="min-h-11 border border-stroke px-4 text-sm font-bold text-white hover:border-white">{tr('Load example')}</button>}
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <form className="no-print space-y-4" onSubmit={(e) => e.preventDefault()}>
          <Group title="What you have">
            <div className="sm:col-span-2">
              <label htmlFor="factory-name" className="block text-sm font-medium text-body">{tr('Factory name')}</label>
              <Input id="factory-name" maxLength={80} value={input.name} onChange={(e) => set('name')(e.target.value)} className="mt-1.5 h-11 bg-black text-base" />
            </div>
            {num('building', 'Building value', '₹ lakh')}
            {num('machinery', 'Machinery value', '₹ lakh')}
            {num('stock', 'Stock value', '₹ lakh')}
            {num('revenuePerDay', 'Sales per day', '₹ lakh')}
            {num('marginPct', 'Margin after variable costs', '%', 100)}
          </Group>
          <Group title="What could hit you">
            <ClimatePanel />
            <LevelField label="Flood" value={input.flood} onChange={set('flood')} />
            <LevelField label="Cyclone" value={input.cyclone} onChange={set('cyclone')} />
            <LevelField label="Long power outage" value={input.power} onChange={set('power')} />
            <LevelField label="Fire" value={input.fire} onChange={set('fire')} />
          </Group>
          <Group title="How ready you are">
            <CheckField label="Key machines sit at ground level" value={input.equipmentOnGround} onChange={set('equipmentOnGround')} />
            <CheckField label="The site waterlogs in heavy rain" value={input.waterlogging} onChange={set('waterlogging')} />
            <CheckField label="The roof is old or metal sheet" value={input.weakRoof} onChange={set('weakRoof')} />
            <CheckField label="Fire systems tested this year" value={input.fireTested} onChange={set('fireTested')} />
            {num('backupHours', 'Backup power', 'hours')}
            {num('supplierBufferDays', 'Critical supplies in stock', 'days')}
            {num('supplierSharePct', 'Output relying on one supplier', '%', 100)}
          </Group>
          <Group title="What your insurance pays up to">
            {num('insuredBuilding', 'Building', '₹ lakh')}
            {num('insuredMachinery', 'Machinery', '₹ lakh')}
            {num('insuredStock', 'Stock', '₹ lakh')}
            {num('insuredBi', 'Lost earnings', '₹ lakh')}
            {num('deductible', 'You pay first, per item', '₹ lakh')}
            {num('biExcessDays', 'Waiting days for lost earnings', 'days')}
            <div className="sm:col-span-2"><CheckField label="Storm and flood are covered" value={input.stfiCovered} onChange={set('stfiCovered')} /></div>
          </Group>
        </form>

        <div className="space-y-4">
          {!hasLoss ? (
            <section className="border border-line bg-card p-6">
              <h2 className="font-display text-xl font-bold text-white">{tr('Your results will show here')}</h2>
              <p className="mt-2 text-base text-body">{tr('Enter what your factory is worth and pick at least one hazard.')}</p>
            </section>
          ) : (
            <>
              <section className="border border-brand-500 bg-card p-5 sm:p-6" aria-live="polite">
                <p className="text-base text-body">{tr('Your costliest event is {h}, at about', { h: tr(worst.label).toLowerCase() })}</p>
                <p className="mt-1 font-display text-4xl font-bold tabular-nums text-white sm:text-5xl">{formatINR(worst.loss)}</p>
                <p className="mt-2 text-base text-body">
                  {tr('You would pay {a} of it yourself and shut for about {n} days.', { a: formatINR(worst.uninsured), n: worst.downtimeDays.toFixed(1) })}
                </p>
                {active.length > 0 && worstThen && (
                  <p className="mt-4 border-t border-line pt-4 text-base text-body">
                    {tr('With the fixes you ticked, the costliest event becomes {h} at {a}, with {b} uninsured.', { h: tr(worstThen.label).toLowerCase(), a: formatINR(worstThen.loss), b: formatINR(worstThen.uninsured) })}
                  </p>
                )}
              </section>

              {now.fixes.length > 0 && (
                <section className="border border-line bg-card p-5 sm:p-6">
                  <h2 className="font-display text-lg font-bold text-white">{tr('What to fix first')}</h2>
                  <p className="mt-1 text-sm text-dim">{tr('Tick a fix to see the results change. Savings overlap, so they do not add up.')}</p>
                  <ol className="mt-4 divide-y divide-line border-y border-line">
                    {now.fixes.map((f) => (
                      <li key={f.id}>
                        <label className="flex cursor-pointer items-start gap-3 py-3">
                          <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-[#FF2626]" checked={applied.includes(f.id)}
                            onChange={(e) => setApplied((p) => (e.target.checked ? [...p, f.id] : p.filter((x) => x !== f.id)))} />
                          <span className="min-w-0 flex-1">
                            <span className="block font-medium text-white">{tr(f.title)}</span>
                            <span className="block text-sm text-dim">{tr(f.detail)}</span>
                            {listed.has(f.id) && <span className="block text-sm text-body">{tr('On your action list')}</span>}
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="block font-display font-bold tabular-nums text-white">{formatINR(Math.max(f.lossCut, f.uninsuredCut))}</span>
                            <span className="block text-xs text-dim">{tr(f.lossCut >= f.uninsuredCut ? 'less loss' : 'more insured')}, {tr(HAZARD_LABEL[f.hazard]).toLowerCase()}</span>
                          </span>
                        </label>
                      </li>
                    ))}
                  </ol>
                  <div className="no-print mt-4" aria-live="polite">
                    {isExample ? <p className="text-sm text-dim">{tr('Enter your own figures to turn fixes into an action list.')}</p>
                      : toAdd.length > 0 ? <button type="button" className="tm-btn tm-btn--solid" onClick={addActions}>{tr('Add ticked fixes to my action list')}</button>
                      : factory.actions.length > 0 && <Link href="/actions" className="font-bold text-brand-500 underline">{tr('Open my action list ({n})', { n: factory.actions.length })}</Link>}
                  </div>
                  <details className="no-print mt-4">
                    <summary className="cursor-pointer font-medium text-white hover:text-brand-500">{tr('Plan with a budget')}</summary>
                    <p className="mt-2 text-sm text-dim">{tr('Enter your budget and what each fix would cost. Fixes left at 0 are skipped.')}</p>
                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      <NumberField label="Your budget" unit="₹ lakh" value={budget} onChange={(v) => { setBudget(v); setPlanNote(''); }} />
                      {now.fixes.map((f) => (
                        <NumberField key={f.id} label={f.title} unit="₹ lakh" value={costs[f.id] ?? 0} onChange={(v) => { setCosts((p) => ({ ...p, [f.id]: v })); setPlanNote(''); }} />
                      ))}
                    </div>
                    <button type="button" className="tm-btn tm-btn--solid mt-4" disabled={budget <= 0} onClick={plan}>{tr('Find the best plan')}</button>
                    <p className="mt-3 text-base text-white" aria-live="polite">{planNote}</p>
                  </details>
                </section>
              )}

              <section className="border border-line bg-card p-5 sm:p-6">
                <h2 className="font-display text-lg font-bold text-white">{tr(active.length > 0 ? 'Loss by event, with your fixes' : 'Loss by event')}</h2>
                <div className="mt-4 space-y-5">
                  {then.outcomes.map((o) => (
                    <div key={o.hazard}>
                      <LossBar label={o.label} insured={o.insured} uninsured={o.uninsured} max={max} />
                      <details className="mt-1 text-sm">
                        <summary className="cursor-pointer text-dim hover:text-white">{tr('What makes up this loss')}</summary>
                        <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-body">
                          {PARTS.filter(([k]) => o.components[k] > 0).map(([k, label]) => (
                            <React.Fragment key={k}><dt>{tr(label)}</dt><dd className="text-right tabular-nums">{formatINR(o.components[k])}</dd></React.Fragment>
                          ))}
                          <dt>{tr('Risk level')}</dt><dd className="text-right"><BandBadge band={o.band} /></dd>
                        </dl>
                        {!o.perilCovered && <p className="mt-2 text-dim">{tr(o.hazard === 'power' ? 'Standard policies rarely pay for an outage without physical damage, so this counts as uninsured.' : 'You said storm and flood are not covered, so all of this is uninsured.')}</p>}
                        {o.averageCut > 0 && <p className="mt-2 text-dim">{tr('{a} of the uninsured part is there only because items are insured for too little.', { a: formatINR(o.averageCut) })}</p>}
                      </details>
                    </div>
                  ))}
                </div>
              </section>

              <PolicyCheck input={input} />

              <div className="no-print flex flex-wrap gap-2">
                <Link href="/report" className="inline-flex min-h-11 items-center gap-2 border border-stroke px-4 text-sm font-bold text-white hover:border-white"><FileText className="h-4 w-4" aria-hidden /> {tr('Full report')}</Link>
                <button type="button" onClick={share} className="inline-flex min-h-11 items-center gap-2 border border-stroke px-4 text-sm font-bold text-white hover:border-white"><Link2 className="h-4 w-4" aria-hidden /> {tr('Copy share link')}</button>
                <Link href="/plan" className="inline-flex min-h-11 items-center border border-stroke px-4 font-display text-sm font-bold text-white hover:border-white">{tr('Make an emergency plan')}</Link>
                <p className="w-full text-sm text-body" aria-live="polite">{note}</p>
              </div>
              <p className="text-sm leading-relaxed text-dim">
                {tr('A planning estimate built on simplified, uncalibrated damage assumptions. It is not a forecast, and it is not insurance advice. Check your policy with a licensed adviser.')}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

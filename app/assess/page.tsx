'use client';

import type { JSX } from 'react';
import { useTr } from '@/lib/i18n';
import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { FileText, Link2 } from 'lucide-react';
import { ClimatePanel } from '@/components/assess/ClimatePanel';
import { PolicyCheck } from '@/components/assess/PolicyCheck';
import { blankBuilding, MAX_BUILDINGS, newId, useBuilding } from '@/lib/buildings';
import { newAction } from '@/lib/engines/actions';
import { CheckField, LevelField, NumberField } from '@/components/assess/Fields';
import { BandBadge } from '@/components/common/BandBadge';
import { LossBar } from '@/components/home/LossBar';
import { Input } from '@/components/ui/input';
import { exampleFor } from '@/lib/engines/examples';
import { isHome, isUse, profileOf, type BuildingUse } from '@/lib/engines/uses';
import { UsePicker } from '@/components/design/UsePicker';
import { townPlace } from '@/components/design/StartDesign';
import { nearestTown, quakeLevel } from '@/lib/towns';
import { assess, bestPlan, biggestBill, BLANK_INPUT, HAZARD_LABEL, sanitizeInput, type AssessmentInput } from '@/lib/engines/assessment';
import { formatINR } from '@/lib/format';

const PARTS = [
  ['physical', 'Building and equipment'], ['inventory', ''], ['bi', ''],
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
  const { ready, site, sites, update, setInput, add, select } = useBuilding();
  const { input, isExample } = site;
  const kind = profileOf(input.use), home = isHome(input.use);
  const [choosing, setChoosing] = useState(false);
  const [peek, setPeek] = useState(false);
  const [costs, setCosts] = useState<Record<string, number>>({});
  const [budget, setBudget] = useState(0);
  const [planNote, setPlanNote] = useState('');
  const [note, setNote] = useState('');
  const [applied, setApplied] = useState<string[]>([]);

  useEffect(() => { setApplied([]); setCosts({}); setPlanNote(''); setNote(''); }, [site.id]);

  // The home page hands over the kind of building and the nearest city the same way.
  useEffect(() => {
    if (!ready) return;
    const q = new URLSearchParams(window.location.hash.slice(1)), u = q.get('use');
    if (!isUse(u)) return;
    window.history.replaceState(null, '', window.location.pathname);
    const place = townPlace(q.get('city') ?? '');
    const make = { isExample: false, place, climate: null, input: { ...BLANK_INPUT, use: u, marginPct: profileOf(u).trades ? 0 : 100, earthquake: place ? quakeLevel(nearestTown(place).town.zone) : ('none' as const) } };
    if (isExample) update((f) => ({ ...f, ...make }));
    else if (sites.length >= MAX_BUILDINGS) window.alert(tr('You already have {n} buildings. Delete one first.', { n: MAX_BUILDINGS }));
    else add({ ...blankBuilding(newId()), ...make });
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  // Shared answers travel after the #, which browsers never send to the server. They open as a separate site.
  useEffect(() => {
    if (!ready || !window.location.hash.startsWith('#a=')) return;
    const text = window.location.hash.slice(3);
    window.history.replaceState(null, '', window.location.pathname);
    try {
      const shared = sanitizeInput(JSON.parse(decodeURIComponent(text)));
      const same = sites.find((f) => !f.isExample && JSON.stringify(f.input) === JSON.stringify(shared));
      if (same) select(same.id);
      else if (sites.length >= MAX_BUILDINGS) window.alert(tr('You already have {n} buildings. Delete one to open this link.', { n: MAX_BUILDINGS }));
      else if (sites.length === 1 && isExample) update((f) => ({ ...f, isExample: false, input: shared }));
      else add({ ...blankBuilding(newId()), isExample: false, input: shared });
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
  const num = (key: keyof AssessmentInput & string, label: string, unit: string, max?: number, scale?: number) => (
    <NumberField label={label} unit={unit} max={max} scale={scale} value={input[key] as number} onChange={set(key) as (v: number) => void} />
  );
  const setUse = (use: BuildingUse) => {
    setChoosing(false);
    const next = profileOf(use);
    // Safety answers and trade questions belong to one kind of building, so they start again with another.
    if (isExample) update((f) => ({ ...f, isExample: false, input: { ...BLANK_INPUT, use, marginPct: next.trades ? 0 : 100 } }));
    else if (use !== input.use) setInput({ use, safety: [], ...(next.trades ? {} : { marginPct: 100, supplierSharePct: 0, supplierBufferDays: 0 }) });
  };
  const start = (next: AssessmentInput, example: boolean) => {
    if (!isExample && !window.confirm(tr('Replace the answers you have entered?'))) return;
    update((f) => ({ ...f, input: next, isExample: example }));
    setPeek(example);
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

  const listed = new Set(site.actions.map((a) => a.fixId));
  const toAdd = active.filter((f) => !listed.has(f.id));
  const addActions = () => {
    update((f) => ({ ...f, actions: [...f.actions, ...toAdd.map((x) => ({ ...newAction(newId(), x.title, x.id), cost: costs[x.id] ?? 0 }))] }));
    setApplied([]);
  };

  const unsafe = kind.safety.filter((s) => !input.safety.includes(s.id));
  const unlisted = unsafe.filter((s) => !listed.has(`safety:${s.id}`));
  const worst = now.outcomes[0];
  const bill = biggestBill(now.outcomes);
  const worstThen = then.outcomes[0];
  const max = Math.max(1, ...now.outcomes.map((o) => o.loss));
  const hasLoss = !!worst && worst.loss > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">{input.name && !isExample ? input.name : tr('Check a building')}</h1>
          <p className="mt-2 max-w-2xl text-base text-body">
            {tr(isExample ? (peek ? 'These are example figures. Choose a kind of building above to enter your own.' : 'See what a flood, storm, earthquake, fire or long power cut could cost you, and what to do about it.') : 'Results update as you type, and your answers are saved in this browser.')} <Link href="/methodology" className="underline hover:text-white">{tr('How the model works')}</Link>
          </p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          {!isExample && <button type="button" onClick={() => start({ ...BLANK_INPUT, use: input.use, marginPct: kind.trades ? 0 : 100 }, false)} className="min-h-11 border border-stroke px-4 text-sm font-bold text-white hover:border-white">{tr('Clear form')}</button>}
          {!isExample && site.actions.length === 0 && <button type="button" onClick={() => start(exampleFor(input.use), true)} className="min-h-11 border border-stroke px-4 text-sm font-bold text-white hover:border-white">{tr('Load example')}</button>}
        </div>
      </div>

      {isExample || choosing ? (
        <section className="no-print border border-line bg-card p-5 sm:p-6">
          <h2 className="font-display text-xl font-bold text-white">{tr('What kind of building is it?')}</h2>
          <p className="mb-4 mt-1 text-base text-body">{tr('The questions, the insurance check and the emergency plan change to suit it.')}</p>
          <UsePicker value={isExample ? null : input.use} onChange={setUse} />
          {choosing && !isExample && <button type="button" className="mt-4 min-h-11 text-sm font-bold text-body underline hover:text-white" onClick={() => setChoosing(false)}>{tr('Cancel')}</button>}
        </section>
      ) : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-l-2 border-brand-500 pl-4">
          <p className="font-display text-lg font-bold text-white">{tr(kind.label)}</p>
          {site.design ? <p className="text-base text-body">{tr('Building value, risks and protection come from your design.')} <Link href="/design" className="font-bold text-brand-500 underline">{tr('Open the design')}</Link></p>
            : <button type="button" className="no-print min-h-11 text-sm font-bold text-body underline hover:text-white" onClick={() => setChoosing(true)}>{tr('Change')}</button>}
        </div>
      )}

      {isExample && !peek ? (
        <button type="button" className="min-h-11 text-base font-bold text-body underline hover:text-white" onClick={() => { update((f) => ({ ...f, input: exampleFor('house') })); setPeek(true); }}>{tr('Or look at a finished example')}</button>
      ) : (
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <form className="no-print space-y-4" onSubmit={(e) => e.preventDefault()}>
          <Group title="What you have">
            <div className="sm:col-span-2">
              <label htmlFor="building-name" className="block text-sm font-medium text-body">{tr('Building name')}</label>
              <Input id="building-name" maxLength={80} value={input.name} onChange={(e) => set('name')(e.target.value)} className="mt-1.5 h-11 bg-black text-base" />
            </div>
            {num('building', 'Building value', '₹ lakh')}
            {num('machinery', kind.equipment, '₹ lakh')}
            {num('stock', kind.stock, '₹ lakh')}
            {home ? num('revenuePerDay', kind.perDay, '₹', undefined, 100_000) : num('revenuePerDay', kind.perDay, '₹ lakh')}
            {kind.trades && num('marginPct', 'Margin after variable costs', '%', 100)}
          </Group>
          <Group title="What could hit you">
            <ClimatePanel onPlace={(p) => setInput({ earthquake: quakeLevel(nearestTown(p).town.zone) })} />
            <LevelField label="Flood" value={input.flood} onChange={set('flood')} />
            <LevelField label="Cyclone" value={input.cyclone} onChange={set('cyclone')} />
            <LevelField label="Earthquake" value={input.earthquake} onChange={set('earthquake')} />
            <LevelField label="Long power outage" value={input.power} onChange={set('power')} />
            <LevelField label="Fire" value={input.fire} onChange={set('fire')} />
          </Group>
          <Group title="How ready you are">
            <CheckField label={home ? 'Appliances or the meter are at ground level' : 'Key equipment sits at ground level'} value={input.equipmentOnGround} onChange={set('equipmentOnGround')} />
            <CheckField label="The site waterlogs in heavy rain" value={input.waterlogging} onChange={set('waterlogging')} />
            <CheckField label="The roof is old or metal sheet" value={input.weakRoof} onChange={set('weakRoof')} />
            <CheckField label={home ? 'Smoke alarms and an extinguisher are fitted' : 'Fire systems tested this year'} value={input.fireTested} onChange={set('fireTested')} />
            <CheckField label="Built or strengthened for earthquakes" value={input.quakeSafe} onChange={set('quakeSafe')} />
            {num('backupHours', 'Backup power', 'hours')}
            {kind.trades && num('supplierBufferDays', 'Critical supplies in stock', 'days')}
            {kind.trades && num('supplierSharePct', 'Output relying on one supplier', '%', 100)}
          </Group>
          <Group title="Keeping people safe">
            <p className="text-sm text-dim sm:col-span-2">{tr('Tick what is already true. The rest become suggested jobs.')}</p>
            {kind.safety.map((s) => <div key={s.id} className="sm:col-span-2"><CheckField label={s.ask} value={input.safety.includes(s.id)} onChange={(v) => setInput({ safety: v ? [...input.safety, s.id] : input.safety.filter((x) => x !== s.id) })} /></div>)}
          </Group>
          <Group title="What your insurance pays up to">
            {num('insuredBuilding', 'Building', '₹ lakh')}
            {num('insuredMachinery', kind.equipment, '₹ lakh')}
            {num('insuredStock', kind.stock, '₹ lakh')}
            {num('insuredBi', kind.cover, '₹ lakh')}
            {num('deductible', 'You pay first, per item', '₹ lakh')}
            {!home && num('biExcessDays', 'Waiting days for lost earnings', 'days')}
            <div className="sm:col-span-2"><CheckField label="Storm and flood are covered" value={input.stfiCovered} onChange={set('stfiCovered')} /></div>
            <div className="sm:col-span-2"><CheckField label="Earthquake is covered" value={input.quakeCovered} onChange={set('quakeCovered')} /></div>
          </Group>
        </form>

        <div className="space-y-4">
          {!hasLoss ? (
            <section className="border border-line bg-card p-6">
              <h2 className="font-display text-xl font-bold text-white">{tr('Your results will show here')}</h2>
              <p className="mt-2 text-base text-body">{tr('Enter what your building is worth and pick at least one hazard.')}</p>
            </section>
          ) : (
            <>
              <section className="border border-brand-500 bg-card p-5 sm:p-6" aria-live="polite">
                <p className="text-base text-body">{tr('Your costliest event is {h}, at about', { h: tr(worst.label).toLowerCase() })}</p>
                <p className="mt-1 font-display text-4xl font-bold tabular-nums text-white sm:text-5xl">{formatINR(worst.loss)}</p>
                <p className="mt-2 text-base text-body">
                  {tr(home ? 'You would pay {a} of it yourself and be out for about {n} days.' : 'You would pay {a} of it yourself and shut for about {n} days.', { a: formatINR(worst.uninsured), n: worst.downtimeDays.toFixed(1) })}
                </p>
                {bill && <p className="mt-2 text-base font-medium text-white">{tr('Your own biggest bill would be after: {h}, {a}.', { h: tr(bill.label).toLowerCase(), a: formatINR(bill.uninsured) })}</p>}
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
                          <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-brand-500" checked={applied.includes(f.id)}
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
                      : site.actions.length > 0 && <Link href="/actions" className="font-bold text-brand-500 underline">{tr('Open my action list ({n})', { n: site.actions.length })}</Link>}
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
                            <React.Fragment key={k}><dt>{tr(label || (k === 'inventory' ? kind.stock : kind.cover))}</dt><dd className="text-right tabular-nums">{formatINR(o.components[k])}</dd></React.Fragment>
                          ))}
                          <dt>{tr('Risk level')}</dt><dd className="text-right"><BandBadge band={o.band} /></dd>
                        </dl>
                        {!o.perilCovered && <p className="mt-2 text-dim">{tr(o.hazard === 'earthquake' ? 'You said earthquakes are not covered, so all of this is uninsured.' : o.hazard === 'power' ? 'Standard policies rarely pay for an outage without physical damage, so this counts as uninsured.' : 'You said storm and flood are not covered, so all of this is uninsured.')}</p>}
                        {o.averageCut > 0 && <p className="mt-2 text-dim">{tr('{a} of the uninsured part is there only because items are insured for too little.', { a: formatINR(o.averageCut) })}</p>}
                      </details>
                    </div>
                  ))}
                </div>
              </section>

              {unsafe.length > 0 && (
                <section className="border border-line bg-card p-5 sm:p-6">
                  <h2 className="font-display text-lg font-bold text-white">{tr('To keep people safe')}</h2>
                  <p className="mt-1 text-sm text-dim">{tr('These protect lives, so they have no rupee figure.')}</p>
                  <ul className="mt-3 divide-y divide-line border-y border-line">
                    {unsafe.map((s) => <li key={s.id} className="py-3"><p className="text-base font-medium text-white">{tr(s.job)}</p><p className="text-sm text-body">{tr(s.why)}</p></li>)}
                  </ul>
                  {!isExample && unlisted.length > 0 && <button type="button" className="no-print tm-btn tm-btn--solid mt-4" onClick={() => update((f) => ({ ...f, actions: [...f.actions, ...unlisted.map((s) => newAction(newId(), s.job, `safety:${s.id}`))].slice(0, 200) }))}>{tr('Add these to my action list')}</button>}
                </section>
              )}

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
      )}
    </div>
  );
}

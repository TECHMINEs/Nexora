'use client';

import type { JSX } from 'react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Download, Printer } from 'lucide-react';
import { ClimatePanel } from '@/components/assess/ClimatePanel';
import { LevelField, NumberField } from '@/components/assess/Fields';
import { Building3D } from '@/components/design/Building3D';
import { CheckGroups, CheckRow, Tally } from '@/components/design/Checks';
import { LengthField, Stepper, Toggle, UnitSwitch } from '@/components/design/Controls';
import { Drawings } from '@/components/design/Drawings';
import { FloorPlan } from '@/components/design/FloorPlan';
import { PlotView } from '@/components/design/PlotView';
import { siteFacts, StartDesign } from '@/components/design/StartDesign';
import { UsePicker } from '@/components/design/UsePicker';
import { Input } from '@/components/ui/input';
import { blankBuilding, isoDay, MAX_BUILDINGS, newId, saveFile, useBuilding, type Place } from '@/lib/buildings';
import { newAction } from '@/lib/engines/actions';
import { assess, BLANK_INPUT, HAZARD_LABEL } from '@/lib/engines/assessment';
import { suggestLevels } from '@/lib/engines/climate';
import { approvals, checkDesign, fitToRules, fixAll, floorArea, footprint, newDesign, refit, restack, suggestAll, toDxf, toInput, unprotected, type Check, type Design, type LevelKey } from '@/lib/engines/design';
import { isHome, profileOf, type BuildingUse } from '@/lib/engines/uses';
import { formatINR } from '@/lib/format';
import { useTr } from '@/lib/i18n';
import { bookById, BOOKS, BASELINE, isStale } from '@/lib/rules';
import { type Zone } from '@/lib/towns';
import { useUnits } from '@/lib/units';

const STEPS = ['Place and rules', 'Size and shape', 'Rooms', 'Protection', 'Your plan'] as const;
const BTN = 'inline-flex min-h-11 items-center gap-2 border border-stroke px-4 text-sm font-bold text-white hover:border-white disabled:opacity-40';
const CARD = 'border border-line bg-card p-5 sm:p-6';
const H2 = 'font-display text-xl font-bold text-white';

/** The protections a design can switch on, and what turning each one off does. */
const GUARDS: { key: 'frame' | 'roof' | 'drains' | 'fire'; label: string; detail: string }[] = [
  { key: 'frame', label: 'Earthquake-resistant frame', detail: 'Columns and beams detailed to bend without breaking, as IS 13920 asks.' },
  { key: 'roof', label: 'Roof tied down for strong wind', detail: 'A concrete roof, or sheets bolted to the frame with cyclone washers.' },
  { key: 'drains', label: 'Drains and a pump', detail: 'Ground sloped away from the walls, drains sized for heavy rain, and a tested pump.' },
  { key: 'fire', label: 'Alarms and extinguishers', detail: 'Smoke alarms on every floor, extinguishers by the exits, and sprinklers where the rules ask.' },
];

export default function DesignPage(): JSX.Element {
  const tr = useTr();
  const { len, area } = useUnits();
  const { ready, site, sites, update, add, select } = useBuilding();
  const [step, setStep] = useState(0);
  const [starting, setStarting] = useState(false);
  const [note, setNote] = useState('');
  const [level, setLevel] = useState<LevelKey>('G');
  const top = useRef<HTMLDivElement>(null);
  const d = site.design;

  // A link such as /design#use=shop&city=Pune asks for a new design, even from this page.
  useEffect(() => {
    if (!ready) return;
    const asked = () => { if (new URLSearchParams(window.location.hash.slice(1)).get('use')) setStarting(true); };
    asked();
    window.addEventListener('hashchange', asked);
    return () => window.removeEventListener('hashchange', asked);
  }, [ready]);
  useEffect(() => { setNote(''); }, [site.id, step]);
  const change = (next: Design) => update((f) => ({ ...f, isExample: false, design: next, input: toInput(next, f.input) }));

  // Use the rain history as soon as it arrives, unless the owner has already said otherwise.
  const seen = useRef(site.climate);
  useEffect(() => {
    if (d && site.climate && !seen.current && d.floodLevel === 'low') change({ ...d, floodLevel: suggestLevels(site.climate).flood });
    seen.current = site.climate;
  }, [site.climate]); // eslint-disable-line react-hooks/exhaustive-deps

  const checks = useMemo(() => (d ? checkDesign(d) : []), [d]);
  const planned = useMemo(() => assess(site.input), [site.input]);
  const bare = useMemo(() => (d ? assess(toInput(unprotected(d), site.input)) : null), [d, site.input]);

  if (!ready) return <div className="min-h-[70vh]" />;
  if (!d || starting) {
    const begin = (design: Design, place: Place) => {
      const make = { design, place, climate: null, isExample: false, input: toInput(design, { ...BLANK_INPUT, use: design.use }) };
      if (site.isExample && !site.design) update((f) => ({ ...f, ...make }));
      else if (sites.length >= MAX_BUILDINGS) { window.alert(tr('You already have {n} buildings. Delete one first.', { n: MAX_BUILDINGS })); return; }
      else add({ ...blankBuilding(newId()), ...make });
      setStarting(false);
      setStep(1);
    };
    return <StartDesign onStart={begin} onCancel={d ? () => setStarting(false) : undefined} />;
  }

  const book = bookById(d.bookId), home = isHome(d.use), kind = profileOf(d.use);
  const fixes = checks.filter((c) => c.state === 'fix');
  const fixable = fixes.filter((c) => c.fix);
  const unread = checks.some((c) => c.id === 'setbacks');
  const problems = new Set(fixes.map((c) => c.id));
  const apply = (c: Check) => c.fix && change(restack(c.fix(d)));
  const go = (n: number) => { setStep(n); top.current?.scrollIntoView({ block: 'start' }); };
  const sizes = (patch: Partial<Design>) => change(restack(refit(d, { ...d, ...patch })));
  const worth = (off: Partial<Design>) => {
    const now = planned.outcomes, then = assess(toInput({ ...d, ...off }, site.input)).outcomes;
    return Math.max(0, ...then.map((o) => o.loss - (now.find((x) => x.hazard === o.hazard)?.loss ?? 0)));
  };
  const setUse = (use: BuildingUse) => {
    if (use === d.use || !window.confirm(tr('Draw a new building of this kind? Your rooms will be replaced.'))) return;
    change({ ...newDesign({ use, bookId: d.bookId, zone: d.zone, zoneFrom: d.zoneFrom, wind: d.wind, plotW: d.plotW, plotD: d.plotD, road: d.road }), own: d.own, floodDepth: d.floodDepth, floodLevel: d.floodLevel });
  };
  const move = (p: Place) => change({ ...d, ...siteFacts(p) });
  const jobs = approvals(d);
  const listed = new Set(site.actions.map((a) => a.title));
  const todo = [...fixes.filter((c) => !c.params).map((c) => tr('Fix the design: {t}', { t: c.title.toLowerCase() })), ...checks.filter((c) => c.state === 'ask' && c.id !== 'fire' && !c.params).map((c) => tr('Ask about: {t}', { t: c.title.toLowerCase() })), ...jobs.map((j) => j.title)].filter((t) => !listed.has(t));
  const max = Math.max(1, ...(bare?.outcomes ?? []).map((o) => o.loss));
  const designs = sites.filter((s) => s.design);

  return (
    <div className="space-y-6" ref={top}>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 flex-1 basis-72">
          <label htmlFor="design-name" className="text-sm font-medium text-body">{tr('Name of this building')}</label>
          <Input id="design-name" maxLength={80} placeholder={tr('For example, New family home')} value={site.input.name} onChange={(e) => update((f) => ({ ...f, input: { ...f.input, name: e.target.value } }))} className="mt-1 h-12 max-w-xl bg-black font-display text-xl font-bold print:placeholder:opacity-0" />
          <p className="mt-2 text-base text-body">{tr(kind.label)}{site.place && <>, {site.place.name}</>}. {tr(d.floors === 1 ? '{a} on one floor.' : '{a} on {n} floors.', { a: area(floorArea(d)), n: d.floors })}</p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
          <UnitSwitch />
          {designs.length > 1 && (
            <select aria-label={tr('Open another design')} value={site.id} onChange={(e) => select(e.target.value)} className="h-11 max-w-[14rem] border border-line bg-black px-3 text-sm text-white">
              {designs.map((s) => <option key={s.id} value={s.id}>{s.input.name || tr(profileOf(s.input.use).label)}</option>)}
            </select>
          )}
          <button type="button" className={BTN} onClick={() => setStarting(true)}>{tr('New design')}</button>
        </div>
      </header>

      <nav aria-label={tr('Steps')} className="no-print overflow-x-auto">
        <ol className="steps grid min-w-[36rem] grid-cols-5 border border-line">
          {STEPS.map((s, n) => <li key={s} className={n ? 'border-l border-line' : ''}><button type="button" aria-current={step === n ? 'step' : undefined} onClick={() => setStep(n)} className={`min-h-12 w-full px-2 text-sm font-bold ${step === n ? 'bg-brand-500 text-black' : 'bg-black text-dim hover:text-white'}`}>{n + 1}. {tr(s)}</button></li>)}
        </ol>
      </nav>

      <div className={step === 4 ? '' : 'grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]'}>
        <div className="min-w-0 space-y-5">
          {step === 0 && (
            <>
              <section className={CARD}>
                <h2 className={H2}>{tr('Place')}</h2>
                <div className="mt-4"><ClimatePanel key={site.id} auto inUse={{ flood: d.floodLevel }} onUse={(l) => change({ ...d, floodLevel: l.flood })} onPlace={move} /></div>
                <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="border border-line bg-black p-4"><dt className="text-sm text-body">{tr('Earthquake zone')}</dt><dd className="mt-1 font-display text-2xl font-bold text-white">{d.zone}</dd><dd className="text-sm text-dim">{tr('From {t}. II is the lowest, V the highest.', { t: d.zoneFrom })}</dd></div>
                  <div className="border border-line bg-black p-4"><dt className="text-sm text-body">{tr('Wind to design for')}</dt><dd className="mt-1 font-display text-2xl font-bold text-white">{d.wind ? tr('{n} km/h', { n: Math.round(d.wind * 3.6) }) : tr('Ask your engineer')}</dd><dd className="text-sm text-dim">{tr('IS 875 (Part 3), at 10 m above open ground.')}</dd></div>
                </dl>
                <label className="mt-4 block text-sm font-medium text-body">{tr('Change the zone if your engineer says so')}
                  <select value={d.zone} onChange={(e) => change({ ...d, zone: e.target.value as Zone, zoneFrom: tr('your choice') })} className="mt-1.5 block h-11 border border-line bg-black px-3 text-base text-white">{(['II', 'III', 'IV', 'V'] as Zone[]).map((z) => <option key={z}>{z}</option>)}</select>
                </label>
              </section>
              <section className={CARD}>
                <h2 className={H2}>{tr('Rules for this place')}</h2>
                <label className="mt-4 block text-sm font-medium text-body">{tr('Rule book')}
                  <select value={d.bookId} onChange={(e) => change({ ...d, bookId: e.target.value })} className="mt-1.5 block h-11 w-full border border-line bg-black px-3 text-base text-white">{[...BOOKS, BASELINE].map((b) => <option key={b.id} value={b.id}>{b.id === 'in' ? tr('National rules only') : `${b.state}: ${b.title}`}</option>)}</select>
                </label>
                <p className="mt-4 text-base text-white">{book.title}, {book.year}</p>
                <p className="mt-1 text-base text-body"><strong className="text-white">{tr('Loaded:')}</strong> {tr(book.has)}</p>
                <p className="mt-1 text-base text-body"><strong className="text-white">{tr('Not loaded:')}</strong> {tr(book.missing)}</p>
                {isStale(isoDay()) && <p className="mt-2 border border-brand-500 p-3 text-base text-white">{tr('These rules were read over a year ago. Confirm every figure before relying on it.')}</p>}
                <p className="mt-2 text-sm"><a href={book.source.url} target="_blank" rel="noopener noreferrer" className="text-dim underline hover:text-white">{book.source.label}</a></p>
                <details className="mt-4" open={d.bookId === 'in'}>
                  <summary className="cursor-pointer font-medium text-white hover:text-brand-500">{tr('Type in figures from your authority')}</summary>
                  <p className="mt-2 text-sm text-dim">{tr('Used wherever the rule book has no figure. Leave a box at 0 if you don’t know it.')}</p>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    {([['front', 'Gap in front'], ['rear', 'Gap at the rear'], ['side1', 'Gap on one side'], ['side2', 'Gap on the other side'], ['height', 'Highest building allowed']] as const).map(([k, l]) => <LengthField key={k} label={l} value={d.own[k]} max={k === 'height' ? 300 : 50} onChange={(n) => change({ ...d, own: { ...d.own, [k]: n } })} />)}
                    <NumberField label="Floor area ratio" unit="×" max={20} value={d.own.far} onChange={(n) => change({ ...d, own: { ...d.own, far: n } })} />
                    <NumberField label="Share of the plot you may cover" unit="%" max={100} value={d.own.coverage} onChange={(n) => change({ ...d, own: { ...d.own, coverage: n } })} />
                  </div>
                  <button type="button" className={`${BTN} mt-3`} onClick={() => change(suggestAll(fitToRules(d)))}>{tr('Redraw to fit these figures')}</button>
                </details>
              </section>
            </>
          )}

          {step === 1 && (
            <>
              <section className={CARD}>
                <div className="flex flex-wrap items-center justify-between gap-3"><h2 className={H2}>{tr('The plot')}</h2><button type="button" className={BTN} onClick={() => change(suggestAll(fitToRules(d)))}>{tr('Fill the space the rules allow')}</button></div>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <LengthField label="Width, along the road" value={d.plotW} min={Math.max(3, d.gaps.left + d.gaps.right + 2.5)} max={500} onChange={(n) => sizes({ plotW: n })} />
                  <LengthField label="Depth, away from the road" value={d.plotD} min={Math.max(3, d.gaps.front + d.gaps.rear + 2.5)} max={500} onChange={(n) => sizes({ plotD: n })} />
                  <LengthField label="Width of the road" value={d.road} min={1} max={100} onChange={(n) => change({ ...d, road: n })} />
                </div>
                <div className="mt-4"><PlotView design={d} onChange={change} /></div>
              </section>
              <section className={CARD}>
                <h2 className={H2}>{tr('Floors')}</h2>
                <div className="mt-4 grid gap-5 sm:grid-cols-2">
                  <Stepper label="Number of floors" value={d.floors} min={1} max={60} onChange={(n) => change(restack({ ...d, floors: n }))} />
                  {d.use === 'apartments' && <Stepper label="Number of homes" value={d.units} min={1} max={500} onChange={(n) => change({ ...d, units: n })} />}
                  <LengthField label="Height of each floor" value={d.floorH} min={2.2} max={15} hint="From one floor to the next, slab included." onChange={(n) => change({ ...d, floorH: n })} />
                  <LengthField label="Ground floor above the ground" value={d.plinth} max={5} hint="Higher keeps more water out." onChange={(n) => change({ ...d, plinth: n })} />
                  <Toggle label="Open parking floor underneath" value={d.stilt} onChange={(v) => change(restack({ ...d, stilt: v }))} />
                  <Toggle label="Basement" value={d.basement} onChange={(v) => change(restack({ ...d, basement: v }))} />
                </div>
              </section>
              <details className={CARD}>
                <summary className="cursor-pointer font-display text-lg font-bold text-white">{tr('Change the kind of building')}</summary>
                <div className="mt-4"><UsePicker value={d.use} onChange={setUse} only={(u) => u !== 'flat'} /></div>
              </details>
            </>
          )}

          {step === 2 && (
            <section className={CARD}>
              <h2 className={H2}>{tr('Rooms')}</h2>
              <p className="mb-4 mt-1 text-base text-body">{tr('This is a first layout to work from. Move things until it suits you, and the checks keep up.')}</p>
              <FloorPlan key={site.id} design={d} problems={problems} want={level} onLevel={setLevel} onChange={change} />
              <div className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
                <LengthField label="Width of the stairs" value={d.stairW} min={0.6} max={4} onChange={(n) => change({ ...d, stairW: n })} />
                <Stepper label="Outside doors on the ground" value={d.exits} min={1} max={4} onChange={(n) => change({ ...d, exits: n })} />
              </div>
            </section>
          )}

          {step === 3 && (
            <>
              <section className={CARD}>
                <h2 className={H2}>{tr('Water')}</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <LengthField label="Highest floodwater seen at the plot" value={d.floodDepth} max={8} hint="Ask the neighbours, and look for old water marks." onChange={(n) => change({ ...d, floodDepth: n, floodLevel: n > 0 && (d.floodLevel === 'none' || d.floodLevel === 'low') ? 'medium' : d.floodLevel })} />
                  <LengthField label="Ground floor above the ground" value={d.plinth} max={5} onChange={(n) => change({ ...d, plinth: n })} />
                  <LevelField label="Flood" value={d.floodLevel} onChange={(v) => change({ ...d, floodLevel: v })} />
                </div>
              </section>
              <section className={CARD}>
                <h2 className={H2}>{tr('What to build in')}</h2>
                <p className="mt-1 text-base text-body">{tr('Each figure is how much bigger the loss from one event would be without it.')}</p>
                <div className="mt-4 grid gap-2">
                  {GUARDS.map((g) => { const v = worth({ [g.key]: false }); const gain = d[g.key] ? v : Math.max(0, ...planned.outcomes.map((o) => o.loss - (assess(toInput({ ...d, [g.key]: true }, site.input)).outcomes.find((x) => x.hazard === o.hazard)?.loss ?? 0))); return <Toggle key={g.key} label={g.label} detail={g.detail} value={d[g.key]} onChange={(x) => change({ ...d, [g.key]: x })} side={gain > 0 && <><span className="block font-display text-lg font-bold tabular-nums text-white">{formatINR(gain)}</span><span className="block text-sm text-dim">{tr(d[g.key] ? 'saved' : 'at stake')}</span></>} />; })}
                  <Toggle label="Rainwater harvesting" detail="A tank or recharge pit fed by the roof." value={d.rainTank} onChange={(v) => change({ ...d, rainTank: v })} />
                  {!home && <Toggle label="Step-free entrance" detail="A ramp no steeper than 1 in 12." value={d.ramp} onChange={(v) => change({ ...d, ramp: v })} />}
                </div>
                <div className="mt-5 max-w-xs"><NumberField label="Backup power" unit="hours" max={720} value={d.backupHours} onChange={(n) => change({ ...d, backupHours: n })} /></div>
              </section>
              <section className={CARD}>
                <h2 className={H2}>{tr('What it will be worth')}</h2>
                <p className="mt-1 text-base text-body">{tr('The building cost starts at a round placeholder. Put in the rate your contractor quotes.')}</p>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <NumberField label="Building cost for each square metre" unit="₹" max={1_000_000} value={d.rate} onChange={(n) => change({ ...d, rate: n })} />
                  <NumberField label={kind.equipment} unit="₹ lakh" value={d.equipment} onChange={(n) => change({ ...d, equipment: n })} />
                  <NumberField label={kind.stock} unit="₹ lakh" value={d.stock} onChange={(n) => change({ ...d, stock: n })} />
                </div>
                <p className="mt-3 text-base text-white">{tr('Building: about {a} for {b}.', { a: formatINR(floorArea(d) * d.rate), b: area(floorArea(d)) })}</p>
              </section>
            </>
          )}

          {step === 4 && (
            <>
              <section className={`${CARD} ${fixes.length || unread ? '' : '!border-band-low'}`}>
                <div className="grid items-center gap-6 lg:grid-cols-[1fr_1.1fr]">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">{fixes.length === 0 ? tr(unread ? 'No problems found, but local rules are missing' : 'Ready to take to an architect') : tr(fixes.length === 1 ? 'One thing left to fix' : '{n} things left to fix', { n: fixes.length })}</h2>
                    <p className="mt-2 text-base text-body">{tr(fixes.length === 0 && unread ? 'Nexora has no setbacks for this place and kind of building. Get them from your authority and type them in under Place and rules.' : fixes.length === 0 ? 'Nothing here breaks a rule Nexora has loaded. An architect and a structural engineer still have to design and sign it.' : 'Fix them here, or decide with your architect.')}</p>
                    <div className="mt-4"><Tally checks={checks} /></div>
                    {fixable.length > 0 && <button type="button" className="tm-btn tm-btn--solid mt-4" onClick={() => change(restack(fixAll(d)))}>{tr('Fix what can be fixed')}</button>}
                  </div>
                  <Building3D design={d} />
                </div>
              </section>

              <section className={`${CARD} break-inside-avoid`}>
                <h2 className={H2}>{tr('What the protection is worth')}</h2>
                <p className="mt-1 text-base text-body">{tr('Loss from one event. Red is the same building with nothing extra, the grey bar is yours.')}</p>
                <div className="mt-5 space-y-5">
                  {(bare?.outcomes ?? []).filter((o) => o.loss > 0).map((o) => {
                    const now = planned.outcomes.find((x) => x.hazard === o.hazard)?.loss ?? 0;
                    return (
                      <div key={o.hazard}>
                        <div className="flex flex-wrap items-baseline justify-between gap-2"><span className="text-base font-medium text-white">{tr(HAZARD_LABEL[o.hazard])}</span><span className="text-sm tabular-nums text-body">{tr('{a} without, {b} as designed', { a: formatINR(o.loss), b: formatINR(now) })}</span></div>
                        <div className="mt-1.5 h-3 bg-panel-2" aria-hidden><div className="print-fill h-full bg-brand-500" style={{ width: `${(100 * o.loss) / max}%` }} /></div>
                        <div className="mt-1 h-3 bg-panel-2" aria-hidden><div className="print-fill h-full bg-gap-protected transition-[width] motion-reduce:transition-none" style={{ width: `${(100 * now) / max}%` }} /></div>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-4 text-sm text-dim">{tr('Planning estimates from simplified damage assumptions that have not been checked against real claims.')} <Link href="/methodology" className="underline hover:text-white">{tr('How the model works')}</Link></p>
              </section>

              <section className={CARD}><h2 className={`${H2} mb-4`}>{tr('Rule by rule')}</h2><CheckGroups checks={checks} onFix={apply} />
                <p className="mt-4 text-sm text-dim">{tr('Checked against {b}. Rules change, and your plot may have conditions of its own.', { b: `${book.title}, ${book.year}` })} <a href={book.source.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">{tr('Open the source')}</a></p>
              </section>

              <section className={CARD}>
                <h2 className={H2}>{tr('The brief')}</h2>
                <dl className="mt-4 grid gap-x-8 gap-y-2 text-base text-body sm:grid-cols-2">
                  {([['Plot', `${len(d.plotW)} × ${len(d.plotD)}, ${area(d.plotW * d.plotD)}`], ['Road', len(d.road)], ['Each floor', area(footprint(d))], ['All floors', area(floorArea(d))], ['Gaps: front, rear, left, right', [d.gaps.front, d.gaps.rear, d.gaps.left, d.gaps.right].map(len).join(', ')], ['Ground floor above the ground', len(d.plinth)], ['Earthquake zone', d.zone], ['Wind to design for', d.wind ? tr('{n} km/h', { n: Math.round(d.wind * 3.6) }) : tr('Ask your engineer')]] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-line py-1.5"><dt>{tr(k)}</dt><dd className="text-right text-white">{v}</dd></div>)}
                </dl>
                <div className="mt-6"><Drawings design={d} /></div>
              </section>

              <section className={`${CARD} break-inside-avoid`}>
                <h2 className={H2}>{tr('From here to moving in')}</h2>
                <ol className="mt-4 divide-y divide-line border-y border-line">{jobs.map((j, n) => <li key={j.id} className="flex gap-4 py-3"><span className="font-display text-xl font-bold text-brand-500">{n + 1}</span><div><p className="text-base font-medium text-white">{tr(j.title)}</p><p className="text-sm text-body">{tr(j.why)}</p></div></li>)}</ol>
                <div className="no-print mt-4" aria-live="polite">
                  {todo.length > 0 ? <button type="button" className="tm-btn tm-btn--solid" onClick={() => { update((f) => ({ ...f, actions: [...f.actions, ...todo.map((t) => newAction(newId(), t))].slice(0, 200) })); setNote(tr('{n} jobs added to your action list.', { n: todo.length })); }}>{tr('Add these to my action list')}</button> : <Link href="/actions" className="inline-flex min-h-11 items-center font-bold text-brand-500 underline">{tr('Open my action list ({n})', { n: site.actions.length })}</Link>}
                  <p className="mt-2 text-base text-white">{note}</p>
                </div>
              </section>

              <div className="no-print flex flex-wrap gap-2">
                <button type="button" className="tm-btn tm-btn--solid" onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" aria-hidden />{tr('Print or save PDF')}</button>
                <button type="button" className={BTN} onClick={() => saveFile(`nexora-${(site.input.name || kind.id).toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'building'}.dxf`, 'application/dxf', toDxf(d))}><Download className="h-4 w-4" aria-hidden />{tr('Drawing file for CAD (DXF)')}</button>
                <Link href="/assess" className={BTN}>{tr('Check its insurance')}</Link>
                <Link href="/plan" className={BTN}>{tr('Make an emergency plan')}</Link>
              </div>
            </>
          )}

          {step < 4 && <div className="no-print flex flex-wrap gap-2">{step > 0 && <button type="button" className={BTN} onClick={() => go(step - 1)}>{tr('Back')}</button>}<button type="button" className="tm-btn tm-btn--solid" onClick={() => go(step + 1)}>{tr('Next: {s}', { s: tr(STEPS[step + 1]) })}</button></div>}
        </div>

        {step < 4 && (
          <aside className="space-y-4 xl:sticky xl:top-16 xl:max-h-[calc(100dvh-5rem)] xl:overflow-y-auto" aria-label={tr('Your building so far')}>
            <div className="border border-line bg-card p-4"><Building3D design={d} open={step === 2 && (level === 'G' || level === 'U') ? (d.stilt ? 'U' : level === 'U' && d.floors === 1 ? 'G' : level) : null} /></div>
            <div className="border border-line bg-card p-4">
              <Tally checks={checks} />
              {fixable.length > 1 && <button type="button" className={`${BTN} mt-3 w-full justify-center`} onClick={() => change(restack(fixAll(d)))}>{tr('Fix all of these')}</button>}
              {fixes.length > 0 ? <ul className="mt-2 divide-y divide-line" aria-live="polite">{fixes.map((c) => <CheckRow key={c.id} check={c} onFix={apply} />)}</ul> : <p className="mt-3 text-base text-body" aria-live="polite">{tr('Nothing breaks a loaded rule.')}</p>}
              <button type="button" className="mt-2 min-h-11 text-sm font-bold text-body underline hover:text-white" onClick={() => go(4)}>{tr('See every check')}</button>
            </div>
          </aside>
        )}
      </div>
      {step < 4 && (
        <div className="no-print sticky bottom-0 z-20 -mx-1 flex items-center justify-between gap-3 border border-line bg-black p-3 xl:hidden">
          <p className="text-base text-white" aria-live="polite">{fixes.length === 0 ? tr('Nothing breaks a loaded rule.') : tr(fixes.length === 1 ? 'One thing to fix' : '{n} things to fix', { n: fixes.length })}</p>
          {fixable.length > 0 ? <button type="button" className="min-h-11 shrink-0 bg-brand-500 px-4 text-sm font-bold text-black" onClick={() => change(restack(fixAll(d)))}>{tr('Fix')}</button> : <button type="button" className="min-h-11 shrink-0 text-sm font-bold text-body underline" onClick={() => go(4)}>{tr('See every check')}</button>}
        </div>
      )}
      <p className="text-sm leading-relaxed text-dim">{tr('A planning aid, not an approved drawing. Only a licensed architect and structural engineer can design and certify a building, and only your authority can approve it.')}</p>
    </div>
  );
}

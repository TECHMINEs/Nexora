'use client';

import type { JSX } from 'react';
import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarPlus, Printer, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { NumberField } from '@/components/assess/Fields';
import { StartFirst } from '@/components/shell/StartFirst';
import { assess, HAZARD_LABEL } from '@/lib/engines/assessment';
import { isLate, newAction, progress, setStatus, toCalendar, type ActionItem, type ActionStatus } from '@/lib/engines/actions';
import { isoDay, newId, saveFile, useBuilding } from '@/lib/buildings';
import { formatDay, formatINR } from '@/lib/format';
import { useTr } from '@/lib/i18n';

const STATUS: [ActionStatus, string][] = [['todo', 'To do'], ['doing', 'Doing'], ['done', 'Done']];
const BTN = 'inline-flex min-h-11 items-center gap-2 border border-stroke px-4 text-sm font-bold text-white hover:border-white disabled:opacity-40';

export default function ActionsPage(): JSX.Element {
  const tr = useTr();
  const { ready, site, update } = useBuilding();
  const [title, setTitle] = useState('');
  const today = isoDay();
  const { actions, input } = site;
  const fixes = useMemo(() => assess(input).fixes, [input]);
  const moved = useMemo(() => progress({ input, actions }), [input, actions]);

  if (!ready) return <div className="min-h-[60vh]" />;
  if (site.isExample) return <StartFirst title="Action list" body="Assess your building, tick the fixes you want, and they become a list here with owners, dates and costs." />;

  const listed = new Set(actions.map((a) => a.fixId));
  const more = fixes.filter((f) => !listed.has(f.id));
  const edit = (id: string, patch: Partial<ActionItem>) => update((f) => ({ ...f, actions: f.actions.map((a) => (a.id === id ? { ...a, ...patch } : a)) }));
  const addOne = (t: string, fixId: string | null = null) => update((f) => ({ ...f, actions: [...f.actions, newAction(newId(), t, fixId)] }));
  const remove = (a: ActionItem) => {
    if (window.confirm(tr('Remove “{t}” from the list?', { t: tr(a.title) }))) update((f) => ({ ...f, actions: f.actions.filter((x) => x.id !== a.id) }));
  };
  const open = actions.filter((a) => a.status !== 'done');
  const late = open.filter((a) => isLate(a, today)).length;
  const dated = open.filter((a) => a.due);
  const rank = (a: ActionItem) => (a.status === 'done' ? '2' : a.due ? `0${a.due}` : '1');
  const sorted = [...actions].sort((a, b) => rank(a).localeCompare(rank(b)));
  const spend = open.reduce((s, a) => s + a.cost, 0);
  const calendar = () => saveFile('nexora-actions.ics', 'text/calendar',
    toCalendar(dated.map((a) => ({ ...a, title: tr(a.title) })), new Date().toISOString().replace(/[-:]|\.\d+/g, '')));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">{tr('Action list')}{input.name && `: ${input.name}`}</h1>
        <p className="mt-2 max-w-2xl text-base text-body">{tr('Mark a fix as done and your loss estimate, report and emergency plan update to match.')}</p>
      </div>

      {actions.length > 0 && (
        <section className="grid border border-line bg-card sm:grid-cols-3" aria-live="polite">
          {[
            [tr('Finished'), `${actions.length - open.length} / ${actions.length}`, late > 0 ? tr('{n} overdue', { n: late }) : tr('None overdue')],
            [tr('Cost of what is left'), formatINR(spend * 100_000), open.some((a) => a.cost === 0) ? tr('Some have no cost yet') : ''],
            [tr('Most you would pay yourself in one event'), formatINR(moved.now), moved.before > moved.now ? tr('Was {a} before your fixes', { a: formatINR(moved.before) }) : ''],
          ].map(([label, value, sub], n) => (
            <div key={label} className="border-b border-line p-5 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
              <p className="text-sm text-body">{label}</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-white">{value}</p>
              <p className={`mt-1 min-h-5 text-sm ${n === 0 && late > 0 ? 'font-bold text-brand-500' : 'text-dim'}`}>{sub}</p>
            </div>
          ))}
        </section>
      )}

      {actions.length === 0 && <p className="border border-line bg-card p-5 text-base text-body">{tr('Nothing on the list yet. Add a suggested fix below, or write your own.')}</p>}
      <ul className="space-y-3">
        {sorted.map((a) => {
          const fix = fixes.find((f) => f.id === a.fixId);
          const worth = a.status === 'done' ? a.saved : fix ? Math.max(fix.lossCut, fix.uninsuredCut) : 0;
          const event = a.status === 'done' ? a.savedOn : fix?.hazard;
          return (
            <li key={a.id} className={`break-inside-avoid border bg-card p-4 sm:p-5 ${isLate(a, today) ? 'border-brand-500' : 'border-line'}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className={`font-display text-lg font-bold ${a.status === 'done' ? 'text-dim line-through' : 'text-white'}`}>{tr(a.title)}</h2>
                  <p className="text-sm text-dim">
                    {worth > 0 && event && tr(a.status === 'done' ? '{h} would now cost you {a} less.' : 'Finish this and {h} would cost you {a} less.', { a: formatINR(worth), h: a.status === 'done' ? tr(HAZARD_LABEL[event]) : tr(HAZARD_LABEL[event]).toLowerCase() })}{' '}
                    {a.status === 'done' && a.doneOn && tr('Done on {d}.', { d: formatDay(a.doneOn) })}
                    {isLate(a, today) && <strong className="text-brand-500">{tr('Overdue')}</strong>}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex border border-line" role="group" aria-label={tr('Status of {t}', { t: tr(a.title) })}>
                    {STATUS.map(([s, label]) => (
                      <button key={s} type="button" aria-pressed={a.status === s} onClick={() => update((f) => setStatus(f, a.id, s, today))}
                        className={`min-h-11 px-3 text-sm font-bold ${a.status === s ? 'bg-white text-black' : 'bg-black text-dim hover:text-white'}`}>{tr(label)}</button>
                    ))}
                  </div>
                  <button type="button" onClick={() => remove(a)} aria-label={tr('Remove {t}', { t: tr(a.title) })} className="no-print inline-flex h-11 w-11 items-center justify-center text-dim hover:text-white"><Trash2 className="h-4 w-4" aria-hidden /></button>
                </div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <label className="text-sm font-medium text-body">{tr('Who')}
                  <Input className="mt-1.5 h-11 bg-black text-base" maxLength={80} value={a.owner} onChange={(e) => edit(a.id, { owner: e.target.value })} />
                </label>
                <label className="text-sm font-medium text-body">{tr('By when')}
                  <Input type="date" className="mt-1.5 h-11 bg-black text-base [color-scheme:dark]" value={a.due} onChange={(e) => edit(a.id, { due: e.target.value })} />
                </label>
                <NumberField label="Cost" unit="₹ lakh" value={a.cost} onChange={(v) => edit(a.id, { cost: v })} />
              </div>
            </li>
          );
        })}
      </ul>

      <section className="no-print border border-line bg-card p-5">
        <h2 className="font-display text-lg font-bold text-white">{tr('Add to the list')}</h2>
        {more.length > 0 && (
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {more.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-3 py-2">
                <span className="text-sm text-body"><strong className="text-white">{tr(f.title)}</strong> {tr('would save up to {a}', { a: formatINR(Math.max(f.lossCut, f.uninsuredCut)) })}</span>
                <button type="button" className={BTN} aria-label={tr('Add {t}', { t: tr(f.title) })} onClick={() => addOne(f.title, f.id)}>{tr('Add')}</button>
              </li>
            ))}
          </ul>
        )}
        <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (title.trim()) { addOne(title.trim()); setTitle(''); } }}>
          <label className="min-w-[14rem] flex-1 text-sm font-medium text-body">{tr('Your own action')}
            <Input className="mt-1.5 h-11 bg-black text-base" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={tr('For example, renew the fire licence')} />
          </label>
          <button type="submit" className={BTN} disabled={!title.trim()}>{tr('Add')}</button>
        </form>
      </section>

      <div className="no-print flex flex-wrap gap-2">
        <button type="button" className={BTN} disabled={dated.length === 0} onClick={calendar}><CalendarPlus className="h-4 w-4" aria-hidden /> {tr('Add due dates to my calendar')}</button>
        <button type="button" className={BTN} disabled={actions.length === 0} onClick={() => window.print()}><Printer className="h-4 w-4" aria-hidden /> {tr('Print this list')}</button>
        <Link href="/report" className={BTN}>{tr('Full report')}</Link>
      </div>
    </div>
  );
}

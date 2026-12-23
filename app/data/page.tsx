'use client';

import type { JSX } from 'react';
import React, { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { blankBuilding, isoDay, MAX_BUILDINGS, newId, parseSaved, saveFile, useBuilding } from '@/lib/buildings';
import { SampleButton } from '@/components/shell/SampleButton';
import { profileOf } from '@/lib/engines/uses';
import { useTr } from '@/lib/i18n';

const BTN = 'inline-flex min-h-11 items-center gap-2 border border-stroke px-4 text-sm font-bold text-white hover:border-white disabled:opacity-40';

export default function DataPage(): JSX.Element {
  const tr = useTr();
  const router = useRouter();
  const { ready, saveFailed, site, sites, select, add, remove, replaceAll, exportText } = useBuilding();
  const [note, setNote] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const own = sites.some((f) => !f.isExample);
  if (!ready) return <div className="min-h-[60vh]" />;

  const restore = async (f: File) => {
    const s = f.size < 5_000_000 ? parseSaved(await f.text().catch(() => null)) : null;
    if (!s) { setNote(tr('That file is not a Nexora backup, so nothing was changed.')); return; }
    if (own && !window.confirm(tr('Replace everything saved here with this backup?'))) return;
    replaceAll(s);
    setNote(tr('Backup restored. Buildings: {n}.', { n: s.factories.length }));
  };
  const wipe = () => {
    if (!window.confirm(tr('Delete all your buildings, actions and contacts from this browser? This can’t be undone.'))) return;
    replaceAll(null);
    try { ['nexora-assessment-v1', 'nexora-plan-v1', 'nexora-inspect-best'].forEach((k) => localStorage.removeItem(k)); } catch {}
    setNote(tr('Everything was deleted.'));
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">{tr('My buildings')}</h1>
        <p className="mt-2 text-base text-body">{tr('Everything you enter stays in this browser. Nexora has no accounts and no server, so keep a backup if the figures matter.')}</p>
      </div>
      {saveFailed && <p role="alert" className="border border-brand-500 bg-card p-4 text-base text-white">{tr('This browser is not letting Nexora save. Your work will be lost when you close the tab, so download a backup.')}</p>}

      <section className="border border-line bg-card p-5">
        <h2 className="font-display text-lg font-bold text-white">{tr('Your buildings')}</h2>
        {!own && <><p className="mt-1 text-base text-body">{tr('Nothing saved yet. A building you design or check appears here.')}</p><SampleButton /></>}
        <ul className={own ? 'mt-3 divide-y divide-line border-y border-line' : 'hidden'}>
          {sites.filter((f) => !f.isExample).map((f) => (
            <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span className="min-w-0"><strong className="block text-white">{f.input.name || tr('Unnamed building')}</strong>
                <span className="text-sm text-dim">{[tr(profileOf(f.input.use).label), f.place?.name, f.design ? tr('Being designed') : null, tr('{n} actions', { n: f.actions.length })].filter(Boolean).join(', ')}</span></span>
              <span className="flex gap-2">
                {f.id === site.id ? <span className="inline-flex min-h-11 items-center px-2 text-sm font-bold text-white">{tr('Open now')}</span>
                  : <button type="button" className={BTN} onClick={() => select(f.id)}>{tr('Open')}</button>}
                <button type="button" className={BTN} onClick={() => { if (window.confirm(tr('Delete {n} and its actions? This can’t be undone.', { n: f.input.name || tr('Unnamed building') }))) remove(f.id); }}>{tr('Delete')}</button>
              </span>
            </li>
          ))}
        </ul>
        <button type="button" className={`${BTN} mt-4`} disabled={sites.length >= MAX_BUILDINGS} onClick={() => { add(blankBuilding(newId())); router.push('/assess'); }}>{tr('Add another building')}</button>
      </section>

      <section className="border border-line bg-card p-5">
        <h2 className="font-display text-lg font-bold text-white">{tr('Backup')}</h2>
        <p className="mt-1 text-sm text-body">{tr('Use a backup to move to another phone or computer.')}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="tm-btn tm-btn--solid" disabled={!own} onClick={() => { saveFile(`nexora-backup-${isoDay()}.json`, 'application/json', exportText()); setNote(tr('Backup downloaded.')); }}>{tr('Download backup')}</button>
          <button type="button" className={BTN} onClick={() => file.current?.click()}>{tr('Restore a backup')}</button>
          <input ref={file} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-label={tr('Backup file')} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void restore(f); }} />
        </div>
        <p className="mt-3 min-h-6 text-base text-white" aria-live="polite">{note}</p>
      </section>

      <section className="border border-line bg-card p-5">
        <h2 className="font-display text-lg font-bold text-white">{tr('What leaves your browser')}</h2>
        <p className="mt-1 text-base text-body">{tr('Only a town name and its map position, sent to Open-Meteo to fetch weather. Your figures, contacts and actions are never sent, unless you copy a share link yourself.')}</p>
        <button type="button" className={`${BTN} mt-4`} disabled={!own} onClick={wipe}>{tr('Delete everything')}</button>
      </section>
    </div>
  );
}

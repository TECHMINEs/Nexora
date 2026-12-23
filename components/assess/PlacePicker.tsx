'use client';

import type { JSX } from 'react';
import React, { useEffect, useRef, useState } from 'react';
import { Input } from '@/components/ui/input';
import { useTr } from '@/lib/i18n';
import type { Place } from '@/lib/buildings';

interface Hit { id: number; name: string; admin1?: string; admin2?: string; latitude: number; longitude: number }

/** Finds an Indian town. Only the typed name leaves the browser. */
export function PlacePicker({ place, onPick, label }: { place: Place | null; onPick: (p: Place) => void; label?: string }): JSX.Element {
  const tr = useTr();
  const [text, setText] = useState('');
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  const ctl = useRef<AbortController | null>(null);
  useEffect(() => () => ctl.current?.abort(), []);

  const search = async () => {
    const q = text.trim();
    if (q.length < 2) return;
    ctl.current?.abort();
    const c = new AbortController();
    ctl.current = c;
    setState('busy');
    setHits(null);
    try {
      const lang = /[\u0900-\u097F]/.test(q) ? 'hi' : 'en';
      const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&countryCode=IN&language=${lang}`, { signal: c.signal });
      if (!r.ok) throw new Error(String(r.status));
      setHits(((await r.json()).results as Hit[] | undefined) ?? []);
      setState('idle');
    } catch {
      if (!c.signal.aborted) setState('failed');
    }
  };

  return (
    <div>
      {/* Not a form of its own: this sits inside the questionnaire's form. */}
      <div role="search" className="flex flex-wrap items-end gap-2">
        <label className="min-w-[12rem] flex-1 text-sm font-medium text-body">{tr(label ?? (place ? 'Change town' : 'Town or city'))}
          <Input className="mt-1.5 h-11 bg-black text-base" maxLength={60} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void search(); } }} placeholder={tr('For example, Howrah')} />
        </label>
        <button type="button" onClick={() => void search()} disabled={state === 'busy' || text.trim().length < 2} className="min-h-11 border border-stroke px-4 text-sm font-bold text-white hover:border-white disabled:opacity-40">{tr(state === 'busy' ? 'Searching…' : 'Search')}</button>
      </div>
      <div aria-live="polite">
        {state === 'failed' && <p className="mt-2 text-sm text-body">{tr('The search didn’t load. Check your connection and try again.')}</p>}
        {hits?.length === 0 && <p className="mt-2 text-sm text-body">{tr('No Indian town found by that name. Try the nearest bigger town.')}</p>}
        {hits && hits.length > 0 && (
          <ul className="mt-2 divide-y divide-line border border-line">
            {hits.map((h) => (
              <li key={h.id}>
                <button type="button" className="min-h-11 w-full bg-black px-3 py-2 text-left text-sm text-white hover:bg-panel-2"
                  onClick={() => { onPick({ name: h.name, region: h.admin1 ?? '', lat: Number(h.latitude.toFixed(3)), lon: Number(h.longitude.toFixed(3)) }); setHits(null); setText(''); }}>
                  <strong>{h.name}</strong> <span className="text-dim">{[h.admin2, h.admin1].filter((x) => x && x !== h.name).join(', ')}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

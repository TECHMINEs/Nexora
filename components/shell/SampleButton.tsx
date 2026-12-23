'use client';

import type { JSX } from 'react';
import React from 'react';
import { MAX_BUILDINGS, useBuilding } from '@/lib/buildings';
import { SAMPLE_ID, sampleBuilding } from '@/lib/sample';
import { useTr } from '@/lib/i18n';

/** Fills every page with one finished building. It sits beside the visitor's own and can be removed. */
export function SampleButton({ className = 'inline-flex min-h-11 items-center text-base font-bold text-body underline hover:text-white' }: { className?: string }): JSX.Element | null {
  const tr = useTr();
  const { ready, sites, add, select } = useBuilding();
  if (!ready) return null;
  const open = () => {
    if (sites.some((s) => s.id === SAMPLE_ID)) select(SAMPLE_ID);
    else if (sites.length >= MAX_BUILDINGS) window.alert(tr('You already have {n} buildings. Delete one first.', { n: MAX_BUILDINGS }));
    else add(sampleBuilding());
    window.scrollTo(0, 0);
  };
  return <button type="button" className={className} onClick={open}>{tr('See a finished example')}</button>;
}

/** Says so wherever the example is open, with the way out beside it. */
export function SampleNotice(): JSX.Element | null {
  const tr = useTr();
  const { ready, site, remove } = useBuilding();
  if (!ready || site.id !== SAMPLE_ID) return null;
  return (
    <aside className="no-print mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border border-line bg-card px-4 py-2">
      <p className="text-base text-body">{tr('This is a finished example with made-up figures. Change anything you like.')}</p>
      <button type="button" className="min-h-11 text-base font-bold text-brand-500 underline" onClick={() => { remove(SAMPLE_ID); window.scrollTo(0, 0); }}>{tr('Remove the example')}</button>
    </aside>
  );
}

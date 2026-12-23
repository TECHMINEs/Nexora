'use client';

import type { JSX } from 'react';
import { useLang, useTr } from '@/lib/i18n';
import React from 'react';
import { usePathname } from 'next/navigation';
import { BANNER_TEXT } from '@/lib/constants';

/** Marks the worked example as made up, and the visitor's own estimates as estimates. */
export function DemoBanner(): JSX.Element | null {
  const tr = useTr();
  const sampleOnly = useLang() === 'hi';
  const path = usePathname();
  const starts = (list: string[]) => list.some((p) => path.startsWith(p));
  const text = starts(['/facility', '/lifecycle', '/replay']) ? BANNER_TEXT
    : starts(['/assess', '/actions', '/report', '/design']) ? 'Planning estimate. Your figures stay in this browser.' : null;
  if (!text) return null;
  return (
    <aside aria-label={tr('Data notice')} className={`demo-banner ${text === BANNER_TEXT ? '' : 'own'} w-full select-none border-b border-stroke bg-white px-4 py-1 text-center text-xs font-semibold text-black`}>{tr(text)}{sampleOnly && text === BANNER_TEXT && ` ${tr('These sample pages are in English only.')}`}</aside>
  );
}

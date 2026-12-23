'use client';

import type { JSX } from 'react';
import React from 'react';
import Link from 'next/link';
import { SampleButton } from './SampleButton';
import { useTr } from '@/lib/i18n';

/** Shown on pages that need the visitor's own answers before they mean anything. */
export function StartFirst({ title, body }: { title: string; body: string }): JSX.Element {
  const tr = useTr();
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="font-display text-3xl font-bold text-white">{tr(title)}</h1>
      <p className="text-base text-body">{tr(body)}</p>
      <div className="flex flex-wrap gap-3"><Link href="/assess" className="tm-btn tm-btn--solid">{tr('Check a building')}</Link><Link href="/design" className="tm-btn">{tr('Design a building')}</Link></div>
      <SampleButton />
    </div>
  );
}

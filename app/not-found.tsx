'use client';

import type { JSX } from 'react';
import React from 'react';
import { HomeLink } from '@/components/shell/HomeLink';
import Link from 'next/link';
import { useTr } from '@/lib/i18n';

export default function NotFound(): JSX.Element {
  const tr = useTr();
  return (
    <div className="max-w-xl space-y-4 py-10">
      <h1 className="font-display text-3xl font-bold text-white">{tr('That page isn’t here')}</h1>
      <p className="text-base text-body">{tr('The address may be mistyped, or the page has moved. Anything you saved is still in this browser.')}</p>
      <div className="flex flex-wrap gap-3">
        <HomeLink className="tm-btn tm-btn--solid">{tr('Go to the home page')}</HomeLink>
        <Link href="/assess" className="tm-btn">{tr('Check a building')}</Link>
      </div>
    </div>
  );
}

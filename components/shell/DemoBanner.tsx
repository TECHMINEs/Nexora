'use client';

import { useTr } from '@/lib/i18n';
import React from 'react';
import { usePathname } from 'next/navigation';
import { BANNER_TEXT } from '@/lib/constants';

export function DemoBanner(): JSX.Element {
  const tr = useTr();
  const path = usePathname();
  const own = path.startsWith('/assess');
  if (path.startsWith('/weather') || path.startsWith('/plan')) return <></>;
  return (
    <aside
      aria-label="Data notice"
      className="demo-banner w-full select-none border-b border-stroke bg-white px-4 py-1 text-center text-xs font-semibold text-black"
    >
      {tr(own ? 'Planning estimate. Your figures stay in this browser.' : BANNER_TEXT)}
    </aside>
  );
}

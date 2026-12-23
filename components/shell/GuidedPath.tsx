'use client';

import type { JSX } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { FacilityId } from '@/lib/types';

/** One-line walkthrough, shown only inside a facility. */
export function GuidedPath({ facilityId }: { facilityId: FacilityId }): JSX.Element | null {
  const pathname = usePathname().replace(/\/$/, '');
  const base = `/facility/${facilityId}`;
  if (!pathname.startsWith('/facility/')) return null;

  const steps = [
    { label: 'Overview', href: base },
    { label: 'Risks', href: `${base}/risk` },
    { label: 'Losses', href: `${base}/scenarios` },
    { label: 'Actions', href: `${base}/mitigation` },
    { label: 'Insurance', href: `${base}/insurance` },
    { label: 'Report', href: `${base}/report` },
  ];
  const active = steps.findIndex((s) => s.href === pathname);
  const next = active >= 0 ? steps[active + 1] : undefined;

  return (
    <nav aria-label="Walkthrough" className="no-print flex items-center gap-3 border-b border-line">
      <ol className="flex min-w-0 flex-1 overflow-x-auto">
        {steps.map((step, i) => (
          <li key={step.href} className="shrink-0">
            <Link href={step.href} aria-current={active === i ? 'step' : undefined}
              className={`flex min-h-11 items-center border-b-2 px-3 text-sm font-medium ${active === i ? 'border-brand-500 text-white' : 'border-transparent text-dim hover:text-white'}`}>
              {i + 1}. {step.label}
            </Link>
          </li>
        ))}
      </ol>
      {next && <Link href={next.href} className="hidden shrink-0 text-sm font-bold text-brand-500 hover:text-white sm:block">Next: {next.label}</Link>}
    </nav>
  );
}

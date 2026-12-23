'use client';

import type { JSX } from 'react';
import { useTr } from '@/lib/i18n';
import React from 'react';
import Link from 'next/link';
import { HomeLink } from './HomeLink';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import type { SideNavProps } from '@/lib/types';
import {
  AlertTriangle, Ambulance, BookOpen, Building2, ClipboardCheck, Database, DraftingCompass, FileCheck2, FileText, GitFork, GraduationCap,
  LayoutDashboard, ListChecks, Network, PlaySquare, Radio, RotateCw, Scale, Search, ShieldCheck, Umbrella, type LucideIcon,
} from 'lucide-react';

interface Item { label: string; href: string; icon: LucideIcon }

const PLAN: Item[] = [
  { label: 'Design a building', href: '/design', icon: DraftingCompass },
  { label: 'Building rules', href: '/rules', icon: Scale },
];
const KEEP: Item[] = [
  { label: 'Check a building', href: '/assess', icon: ClipboardCheck },
  { label: 'Action list', href: '/actions', icon: ListChecks },
  { label: 'Emergency plan', href: '/plan', icon: FileCheck2 },
  { label: 'Weather watch', href: '/weather', icon: Radio },
  { label: 'Report', href: '/report', icon: FileText },
  { label: 'My buildings', href: '/data', icon: Database },
];
const PRACTISE: Item[] = [
  { label: 'Disaster drill', href: '/drill', icon: PlaySquare },
  { label: 'Spot the danger', href: '/inspect', icon: Search },
  { label: 'Replay a real disaster', href: '/replay', icon: RotateCw },
];

export function SideNav({ activeFacilityId }: SideNavProps): JSX.Element {
  const tr = useTr();
  const pathname = usePathname().replace(/(.)\/$/, '$1');
  const base = `/facility/${activeFacilityId}`;
  const sample: Item[] = [
    { label: 'Overview', href: base, icon: Building2 },
    { label: 'Risks', href: `${base}/risk`, icon: AlertTriangle },
    { label: 'Losses', href: `${base}/scenarios`, icon: PlaySquare },
    { label: 'Fixes', href: `${base}/mitigation`, icon: ShieldCheck },
    { label: 'Proof of work', href: `${base}/ledger`, icon: FileCheck2 },
    { label: 'Insurance', href: `${base}/insurance`, icon: Umbrella },
    { label: 'Emergency access', href: `${base}/accessibility`, icon: Ambulance },
    { label: 'Warning signs', href: `${base}/monitoring`, icon: Radio },
    { label: 'Sample report', href: `${base}/report`, icon: FileText },
    { label: 'How one failure spreads', href: '/domino', icon: Network },
    { label: 'Response plan', href: '/lifecycle', icon: GitFork },
  ];
  const inSample = sample.some((x) => x.href === pathname);
  const practising = PRACTISE.some((x) => x.href === pathname);

  const links = (items: Item[]) => (
    <div className="flex flex-col gap-0.5">
      {items.map(({ label, href, icon: Icon }) => {
        const active = pathname === href;
        const To = href === '/' ? HomeLink : Link;
        return (
          <To key={href} href={href} aria-current={active ? 'page' : undefined}
            className={cn('flex min-h-10 items-center gap-3 px-3 py-2 text-sm font-medium leading-snug transition-colors',
              active ? 'bg-brand-500 font-semibold text-black' : 'text-muted-foreground hover:bg-canvas hover:text-ink')}>
            <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-black' : 'text-muted-foreground')} aria-hidden />
            <span>{tr(label)}</span>
          </To>
        );
      })}
    </div>
  );
  const head = 'px-3 text-sm font-bold text-white';

  return (
    <nav className="flex w-full flex-col gap-6 p-4" aria-label={tr('Nexora sections')}>
      {links([{ label: 'Home', href: '/', icon: LayoutDashboard }])}
      <div className="space-y-1"><h2 className={head}>{tr('Before you build')}</h2>{links(PLAN)}</div>
      <div className="space-y-1"><h2 className={head}>{tr('Once it stands')}</h2>{links(KEEP)}</div>
      <div className="space-y-1">
        <h2 className={head}>{tr('Learn')}</h2>
        {links([{ label: 'Practise and learn', href: '/learn', icon: GraduationCap }])}
        {/* The exercises and the ten pages of the worked example are listed only while someone is in them. */}
        {practising && <div className="ml-4 border-l border-line">{links(PRACTISE)}</div>}
        {inSample && <div className="ml-4 border-l border-line">{links(sample)}</div>}
        {links([{ label: 'How the model works', href: '/methodology', icon: BookOpen }])}
      </div>
    </nav>
  );
}

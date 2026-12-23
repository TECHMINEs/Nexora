'use client';

import type { JSX } from 'react';
import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { DemoBanner } from './DemoBanner';
import { SideNav } from './SideNav';
import { FacilitySwitcher } from './FacilitySwitcher';
import { LangToggle, useTr } from '@/lib/i18n';
import { ThemeToggle } from '@/lib/theme';
import { GuidedPath } from './GuidedPath';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { HomeLink } from './HomeLink';
import { SampleNotice } from './SampleButton';
import { Menu } from 'lucide-react';
import BrandFooter from '@/components/brand/BrandFooter';
import type { AppShellProps, FacilityId } from '@/lib/types';

/** Pages that show the open building, where the example has to say it is one. */
const OWN_PAGES = ['/', '/design', '/assess', '/actions', '/plan', '/weather', '/report', '/data'];

export function AppShell({ children }: AppShellProps): JSX.Element {
  const tr = useTr();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => setMobileOpen(false), [pathname]);

  const match = pathname.match(/^\/facility\/([^/]+)/);
  const activeFacilityId = (match && (match[1] === 'fac-wb-metal' || match[1] === 'fac-vz-polymer'))
    ? (match[1] as FacilityId)
    : 'fac-wb-metal';

  return (
    <div className="min-h-screen flex flex-col text-white">
      <DemoBanner />

      {/* Top bar on small screens */}
      <header className="lg:hidden flex items-center justify-between gap-2 p-3 bg-black border-b border-line no-print">
        <div className="flex items-center gap-2 shrink-0">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open menu" className="h-10 w-10 text-neutral-400 hover:text-white">
                <Menu className="w-4 h-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" aria-describedby={undefined} className="top-[var(--bar)] h-[calc(100dvh-var(--bar))] w-72 overflow-y-auto border-r border-line bg-black p-0 pt-8">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <SideNav activeFacilityId={activeFacilityId} />
            </SheetContent>
          </Sheet>
          <HomeLink className="flex items-center gap-2">
            <img src="/Nexora/logo-mark-light.svg" alt="Nexora logo" width={28} height={28} className="only-light w-7 h-7" />
            <img src="/Nexora/logo-mark.svg" alt="Nexora logo" width={28} height={28} className="only-dark w-7 h-7" />
            <span className="wordmark font-display font-bold text-base tracking-[0.03em] uppercase text-white">
              NEX<span className="text-brand-500">ORA</span>
            </span>
          </HomeLink>
        </div>
        <div className="min-w-0 flex-1 flex justify-end gap-2">
          {match ? <FacilitySwitcher currentId={activeFacilityId} /> : <><LangToggle /><ThemeToggle /></>}
        </div>
      </header>

      <div className="flex-1 flex">
        {/* Keep the navigation drawer on medium screens so analysis panels have room. */}
        <aside aria-label="Main menu" className="hidden lg:flex flex-col sticky top-[var(--bar)] h-[calc(100dvh-var(--bar))] w-[260px] shrink-0 bg-black/80 backdrop-blur-xl border-r border-line no-print">
          <HomeLink className="p-4 border-b border-line flex items-center gap-3">
            <img src="/Nexora/logo-mark-light.svg" alt="Nexora logo" width={40} height={40} className="only-light w-10 h-10 flex-shrink-0" />
            <img src="/Nexora/logo-mark.svg" alt="Nexora logo" width={40} height={40} className="only-dark w-10 h-10 flex-shrink-0" />
            <div className="grid leading-none">
              <span className="wordmark font-display font-bold text-xl tracking-[0.03em] text-white uppercase">
                Nex<span className="text-brand-500">ora</span>
              </span>
              <span className="only-light mt-1.5 text-sm text-dim">{tr('Building safety, planned')}</span>
              <span className="only-dark mt-1 text-xs font-mono font-bold tracking-[0.22em] text-brand-500 uppercase">
                By TECHMINES
              </span>
            </div>
          </HomeLink>
          <div className="flex items-center gap-2 border-b border-line p-4"><div className="min-w-0 flex-1"><LangToggle /></div><ThemeToggle /></div>
          <div className="flex-1 overflow-y-auto">
            <SideNav activeFacilityId={activeFacilityId} />
          </div>

        </aside>

        {/* Analysis canvas */}
        <main className="flex-1 min-w-0">
          <div className="max-w-[1500px] mx-auto p-4 sm:p-6 xl:p-8 space-y-7">
            <GuidedPath facilityId={activeFacilityId} />
            {OWN_PAGES.includes(pathname.replace(/(.)\/$/, '$1')) && <SampleNotice />}
            {children}
          </div>
        </main>
      </div>
      <BrandFooter className="no-print" />
    </div>
  );
}

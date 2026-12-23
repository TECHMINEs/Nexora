'use client';

import type { JSX } from 'react';
import React from 'react';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useDemoStore } from '@/lib/store';
import { RotateCcw } from 'lucide-react';
import type { FacilityHeaderProps } from '@/lib/types';

export function FacilityHeader({ facility }: FacilityHeaderProps): JSX.Element {
  const { resetDemo } = useDemoStore();
  // Each inner page has its own main heading, so the site name is one only on the overview.
  const Name = usePathname().replace(/\/$/, '').endsWith(facility.id) ? 'h1' : 'p';

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-card border-b border-line">
      <div className="space-y-0.5">
        <Name className="text-xl sm:text-2xl font-bold font-display leading-snug text-ink">{facility.name}</Name>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {facility.archetype.replace(/\s*\([^)]*§[^)]*\)/g, '')} &bull; {facility.district}, {facility.state}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => resetDemo()}
          className="text-sm h-10 text-muted-foreground hover:text-ink flex items-center gap-1.5"
          title="Undo your scenario and action changes"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset changes</span>
        </Button>
      </div>
    </div>
  );
}

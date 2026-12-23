'use client';

import type { JSX } from 'react';
import React from 'react';
import { GROUPS, USES, profileOf, type BuildingGroup, type BuildingUse } from '@/lib/engines/uses';
import { useTr } from '@/lib/i18n';

/** Home, commercial or public first, then exactly what kind. */
export function UsePicker({ value, onChange, only }: { value: BuildingUse | null; onChange: (u: BuildingUse) => void; only?: (u: BuildingUse) => boolean }): JSX.Element {
  const tr = useTr();
  const [group, setGroup] = React.useState<BuildingGroup>(value ? profileOf(value).group : 'home');
  React.useEffect(() => { if (value) setGroup(profileOf(value).group); }, [value]);
  return (
    <div>
      <div className="grid grid-cols-3 border border-line" role="group" aria-label={tr('Kind of building')}>
        {GROUPS.map((g) => (
          <button key={g.id} type="button" aria-pressed={group === g.id} onClick={() => setGroup(g.id)} className={`min-h-12 px-2 text-base font-bold ${group === g.id ? 'bg-white text-black' : 'bg-black text-dim hover:text-white'}`}>{tr(g.label)}</button>
        ))}
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {USES.filter((u) => u.group === group && (!only || only(u.id))).map((u) => (
          <button key={u.id} type="button" aria-pressed={value === u.id} onClick={() => onChange(u.id)} className={`min-h-16 border p-3 text-left ${value === u.id ? 'border-brand-500 bg-brand-500 text-black' : 'border-line bg-black text-white hover:border-white'}`}>
            <span className="block font-display text-base font-bold">{tr(u.label)}</span>
            <span className={`block text-sm ${value === u.id ? 'text-black' : 'text-dim'}`}>{tr(u.about)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

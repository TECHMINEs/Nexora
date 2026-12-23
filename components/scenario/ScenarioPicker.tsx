import type { JSX } from 'react';
import React from 'react';
import type { ScenarioPickerProps } from '@/lib/types';

export function ScenarioPicker({ scenarios, selectedId, onSelect }: ScenarioPickerProps): JSX.Element {
  return (
    <div className="grid border border-line md:grid-cols-3" role="group" aria-label="Choose a disruption">
      {scenarios.map((s) => (
        <button
          key={s.id}
          type="button"
          aria-pressed={selectedId === s.id}
          onClick={() => onSelect(s.id)}
          className={`min-h-12 px-4 py-2 text-left text-sm font-bold ${selectedId === s.id ? 'bg-brand-500 text-black' : 'bg-black text-dim hover:text-white'}`}
        >
          {s.name}
        </button>
      ))}
    </div>
  );
}

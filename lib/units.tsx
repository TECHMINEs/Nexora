'use client';

import type { JSX } from 'react';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useTr } from './i18n';

// Lengths are always kept in metres. This only changes how they are shown and typed.
export type Unit = 'm' | 'ft';
const FT = 0.3048;
interface UnitApi {
  unit: Unit; setUnit: (u: Unit) => void; short: string;
  /** Metres to a number in the chosen unit, and back. */
  show: (m: number) => number; read: (n: number) => number;
  len: (m: number) => string; area: (m2: number) => string;
}
const Ctx = createContext<UnitApi | null>(null);
const KEY = 'nexora-unit';
const trim = (n: number, places: number) => String(Number(n.toFixed(places)));

export function UnitProvider({ children }: { children: React.ReactNode }): JSX.Element {
  const tr = useTr();
  const [unit, set] = useState<Unit>('m');
  useEffect(() => { try { if (localStorage.getItem(KEY) === 'ft') set('ft'); } catch {} }, []);
  const api = useMemo<UnitApi>(() => {
    const k = unit === 'ft' ? FT : 1, short = tr(unit === 'ft' ? 'ft' : 'm');
    return {
      unit, short, setUnit: (u) => { set(u); try { localStorage.setItem(KEY, u); } catch {} },
      show: (m) => Number((m / k).toFixed(unit === 'ft' ? 1 : 2)), read: (n) => n * k,
      len: (m) => `${trim(m / k, unit === 'ft' ? 1 : 2)} ${short}`,
      area: (m2) => `${Math.round(m2 / (k * k)).toLocaleString('en-IN')} ${tr(unit === 'ft' ? 'sq ft' : 'm²')}`,
    };
  }, [unit, tr]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
export function useUnits(): UnitApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useUnits needs UnitProvider');
  return v;
}

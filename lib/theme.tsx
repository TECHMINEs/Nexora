'use client';

import type { JSX } from 'react';
import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTr } from './i18n';

export type Theme = 'light' | 'dark';
const KEY = 'nexora-theme';
/** Runs before the first paint, so a saved dark choice never flashes white. */
export const THEME_SCRIPT = `try{if(localStorage.getItem('${KEY}')==='dark'){document.documentElement.classList.remove('light');document.documentElement.classList.add('dark')}}catch(e){}`;

export function ThemeToggle({ className = '' }: { className?: string }): JSX.Element {
  const tr = useTr();
  const [theme, setTheme] = useState<Theme>('light');
  useEffect(() => { setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light'); }, []);
  const next: Theme = theme === 'dark' ? 'light' : 'dark';
  const flip = () => {
    document.documentElement.classList.remove(theme);
    document.documentElement.classList.add(next);
    try { localStorage.setItem(KEY, next); } catch {}
    setTheme(next);
  };
  const Icon = theme === 'dark' ? Sun : Moon, label = tr(next === 'dark' ? 'Use the dark theme' : 'Use the light theme');
  return <button type="button" onClick={flip} aria-label={label} title={label} className={`flex h-10 w-10 shrink-0 items-center justify-center border border-line bg-black text-body hover:text-white ${className}`}><Icon className="h-4 w-4" aria-hidden /></button>;
}

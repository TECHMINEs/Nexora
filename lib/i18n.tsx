'use client';

import type { JSX } from 'react';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { HINDI } from './hindi';

type Lang = 'en' | 'hi';
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'en', setLang: () => {} });

export function LangProvider({ children }: { children: React.ReactNode }): JSX.Element {
  const [lang, set] = useState<Lang>('en');
  useEffect(() => {
    try { if (localStorage.getItem('nexora-lang') === 'hi') set('hi'); } catch {}
  }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const setLang = (l: Lang) => {
    set(l);
    try { localStorage.setItem('nexora-lang', l); } catch {}
  };
  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>;
}

/** Translates English text; {placeholders} are filled from vars. */
export function useTr(): (text: string, vars?: Record<string, string | number>) => string {
  const { lang } = useContext(Ctx);
  return (text, vars = {}) =>
    ((lang === 'hi' && HINDI[text]) || text).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

export const useLang = (): Lang => useContext(Ctx).lang;

export function LangToggle(): JSX.Element {
  const { lang, setLang } = useContext(Ctx);
  return (
    <div className="no-print flex shrink-0 border border-line" role="group" aria-label="Language">
      {([['en', 'English'], ['hi', 'हिन्दी']] as const).map(([id, label]) => (
        <button key={id} type="button" lang={id} aria-pressed={lang === id} onClick={() => setLang(id)}
          className={`min-h-10 flex-1 px-3 text-sm font-bold ${lang === id ? 'bg-white text-black' : 'bg-black text-dim hover:text-white'}`}>{label}</button>
      ))}
    </div>
  );
}

'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useTr } from '@/lib/i18n';

const SECONDS = 45;
const PENALTY = 3;
const KEY = 'nexora-inspect-best';
// Boxes in scene units, sized to stay finger-friendly on a phone
const DANGERS: { id: string; box: [number, number, number, number]; name: string; why: string }[] = [
  { id: 'roof', box: [62, 58, 82, 62], name: 'Loose roof sheet', why: 'A cyclone will lift it, then the rain gets in.' },
  { id: 'ext', box: [26, 140, 62, 78], name: 'Missing fire extinguisher', why: 'The hook is empty. A small fire becomes a big one.' },
  { id: 'plug', box: [112, 196, 66, 62], name: 'Overloaded socket', why: 'Too many plugs on one point can start a fire.' },
  { id: 'drum', box: [206, 184, 92, 84], name: 'Flame next to fuel', why: 'Keep sparks well away from fuel drums.' },
  { id: 'exit', box: [18, 356, 78, 92], name: 'Blocked exit', why: 'People must be able to get out in seconds.' },
  { id: 'panel', box: [106, 386, 60, 62], name: 'Electric panel on the floor', why: 'A few centimetres of floodwater will short it.' },
  { id: 'gen', box: [180, 356, 94, 92], name: 'Generator running indoors', why: 'Its fumes can kill without warning.' },
  { id: 'stock', box: [290, 384, 92, 64], name: 'Stock on the floor', why: 'Raise it on pallets, or the first flood ruins it.' },
];

function Scene(): JSX.Element {
  const line = { fill: 'none', stroke: '#A9A9A9', strokeWidth: 2 };
  return (
    <g aria-hidden>
      <rect y="450" width="400" height="30" fill="#171717" />
      <rect x="12" y="90" width="376" height="360" fill="#0E0E0E" stroke="#A9A9A9" strokeWidth="3" />
      <rect x="12" y="266" width="376" height="8" fill="#4D4D4D" />
      {/* roof, with one sheet lifting */}
      {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={6 + i * 65} y={78} width="62" height="12" fill="#A9A9A9" transform={i === 1 ? 'rotate(-24 133 90)' : undefined} />)}
      {/* lamps, windows, fan, worker: all fine */}
      {[120, 300].map((x) => <g key={x}>{[90, 274].map((y) => <path key={y} d={`M${x} ${y}v18m-14 10a14 10 0 0 1 28 0z`} fill="#E2E2E2" stroke="#E2E2E2" strokeWidth="2" />)}</g>)}
      {[165, 232].map((x) => <g key={x}><rect x={x} y="122" width="46" height="38" {...line} /><path d={`M${x + 23} 122v38M${x} 141h46`} {...line} /></g>)}
      {[110, 200].map((x) => <g key={x}><rect x={x} y="306" width="58" height="30" {...line} /><path d={`M${x + 29} 306v30`} {...line} /></g>)}
      <circle cx="334" cy="320" r="22" {...line} /><path d="M334 320l-12-14M334 320l18-5M334 320l-4 18" {...line} />
      <g fill="#E2E2E2"><circle cx="346" cy="182" r="13" /><path d="M330 180a16 16 0 0 1 32 0z" fill="#fff" /><rect x="333" y="198" width="26" height="36" /><path d="M335 234h9v32h-9zM348 234h9v32h-9z" /></g>
      {/* empty extinguisher hook */}
      <rect x="36" y="150" width="42" height="22" fill="#FF2626" /><path d="M57 154c5 5 6 8 6 10a6 6 0 0 1-12 0c0-2 1-5 6-10z" fill="#000" />
      <path d="M57 176v8q0 7 7 7t7-6" {...line} /><path d="M46 180h22v32H46z" fill="none" stroke="#4D4D4D" strokeWidth="1.5" strokeDasharray="4 4" />
      {/* socket */}
      <rect x="130" y="204" width="30" height="22" fill="#E2E2E2" />
      {[-12, -6, 0, 6, 12].map((d) => <path key={d} d={`M${145 + d} 220q${d} 18 ${d * 1.8} 44`} {...line} />)}
      <path d="M162 200l9-7-3 9 8-2" fill="none" stroke="#FF2626" strokeWidth="2.5" />
      {/* drum and torch */}
      <rect x="214" y="206" width="38" height="60" rx="3" fill="#4D4D4D" stroke="#A9A9A9" strokeWidth="2" /><path d="M214 224h38M214 248h38" {...line} /><path d="M233 228c5 6 5 8 5 10a5 5 0 0 1-10 0c0-2 0-4 5-10z" fill="#E2E2E2" />
      <path d="M296 240h-18l-6 6" stroke="#E2E2E2" strokeWidth="5" fill="none" /><path d="M272 246q-14-2-16 10 10 2 18-4z" fill="#FF2626" />
      {/* door with crates in front */}
      <rect x="30" y="372" width="46" height="78" fill="#171717" stroke="#E2E2E2" strokeWidth="2" /><rect x="34" y="356" width="38" height="13" fill="#E2E2E2" /><text x="53" y="366" textAnchor="middle" fontSize="10" fontWeight="700" fill="#000">EXIT</text>
      {[[24, 418, 34], [60, 422, 30], [36, 388, 30]].map(([x, y, w]) => <g key={x}><rect x={x} y={y} width={w} height={w - 2} fill="#2E2E2E" stroke="#A9A9A9" strokeWidth="2" /><path d={`M${x} ${y}l${w} ${w - 2}`} stroke="#A9A9A9" /></g>)}
      {/* panel */}
      <rect x="116" y="400" width="40" height="50" fill="#171717" stroke="#E2E2E2" strokeWidth="2" /><path d="M139 408l-10 18h8l-4 16 12-20h-8z" fill="#FF2626" />
      {/* generator */}
      <rect x="188" y="410" width="72" height="34" fill="#4D4D4D" stroke="#A9A9A9" strokeWidth="2" />{[196, 204, 212].map((x) => <path key={x} d={`M${x} 418v18`} {...line} />)}<circle cx="240" cy="427" r="9" {...line} />
      <path d="M196 444v6M252 444v6M252 410v-12" stroke="#A9A9A9" strokeWidth="4" />
      {[[254, 390, 7], [262, 376, 9], [254, 362, 10]].map(([x, y, r]) => <circle key={y} cx={x} cy={y} r={r} fill="#A9A9A9" opacity="0.45" />)}
      {/* sacks */}
      {[[304, 438], [336, 438], [366, 438], [320, 420], [352, 420], [336, 402]].map(([x, y]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx="17" ry="10" fill="#A9A9A9" stroke="#0E0E0E" strokeWidth="2" />)}
    </g>
  );
}

export default function InspectPage(): JSX.Element {
  const tr = useTr();
  const [stage, setStage] = useState<'ready' | 'play' | 'over'>('ready');
  const [left, setLeft] = useState(SECONDS);
  const [found, setFound] = useState<string[]>([]);
  const [miss, setMiss] = useState<{ x: number; y: number; n: number } | null>(null);
  const [best, setBest] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    try { const b = Number(localStorage.getItem(KEY)); if (b > 0) setBest(b); } catch {}
  }, []);

  useEffect(() => {
    if (stage !== 'play') return;
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [stage]);

  useEffect(() => {
    if (stage === 'play' && left === 0) setStage('over');
  }, [stage, left]);

  const start = () => { setFound([]); setMiss(null); setLeft(SECONDS); setStage('play'); };
  const hit = (id: string) => {
    if (stage !== 'play' || found.includes(id)) return;
    const next = [...found, id];
    setFound(next);
    setMiss(null);
    if (next.length === DANGERS.length) {
      setStage('over');
      if (best === null || left > best) {
        setBest(left);
        try { localStorage.setItem(KEY, String(left)); } catch {}
      }
    }
  };
  const missed = (e: React.MouseEvent) => {
    if (stage !== 'play') return;
    const b = svg.current!.getBoundingClientRect();
    setMiss((m) => ({ x: ((e.clientX - b.left) / b.width) * 400, y: ((e.clientY - b.top) / b.height) * 480, n: (m?.n ?? 0) + 1 }));
    setLeft((s) => Math.max(0, s - PENALTY));
  };

  const won = found.length === DANGERS.length;
  const latest = DANGERS.find((d) => d.id === found[found.length - 1]);
  const listed = stage === 'over' ? DANGERS : DANGERS.filter((d) => found.includes(d.id)).reverse();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">{tr('Spot the danger')}</h1>
        <p className="mt-2 max-w-2xl text-base text-body">{tr('Eight dangers are hiding in this factory. Tap them all in 45 seconds. A wrong tap costs 3.')}</p>
      </div>
      {/* The whole scene has to fit the window: nobody should scroll against the clock. */}
      <div className="grid items-start gap-6 md:grid-cols-[1.4fr_1fr]">
        <div className="mx-auto w-full" style={{ width: 'min(100%, max(18rem, calc((100dvh - 17rem) / 1.2)))' }}>
          <div className="flex items-end justify-between border border-b-0 border-line bg-card px-4 py-3">
            <p className="font-display text-xl font-bold text-white">{tr('{a} of {b} found', { a: found.length, b: DANGERS.length })}</p>
            <p role="timer" className={`font-display text-3xl font-bold tabular-nums ${stage === 'play' && left <= 10 ? 'text-brand-500' : 'text-white'}`}>{left}</p>
          </div>
          <div className="relative">
            <svg ref={svg} viewBox="0 0 400 480" className="block w-full touch-manipulation select-none border border-line bg-black" onClick={missed}>
              <Scene />
              {DANGERS.map((d, n) => {
                const [x, y, w, h] = d.box;
                const got = found.includes(d.id);
                const show = got || stage === 'over';
                return (
                  <rect key={d.id} x={x} y={y} width={w} height={h} fill="transparent" stroke={show ? (got ? '#39FF14' : '#FF2626') : 'transparent'} strokeWidth="3"
                    role="button" tabIndex={stage === 'play' && !got ? 0 : -1} aria-label={show ? tr(d.name) : tr('Spot {n}', { n: n + 1 })}
                    className="cursor-pointer outline-none focus-visible:[stroke:#fff]"
                    onClick={(e) => { e.stopPropagation(); hit(d.id); }}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hit(d.id); } }} />
                );
              })}
              {miss && stage === 'play' && <g key={miss.n} className="pointer-events-none animate-out fade-out fill-mode-forwards duration-1000"><path d={`M${miss.x - 9} ${miss.y - 9}l18 18m0-18l-18 18`} stroke="#FF2626" strokeWidth="4" /><text x={miss.x + 14} y={miss.y + 5} fill="#FF2626" fontSize="18" fontWeight="700">-{PENALTY}</text></g>}
            </svg>
            {stage === 'ready' && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/85">
                <button type="button" className="tm-btn tm-btn--solid" onClick={start}>{tr('Start inspection')}</button>
              </div>
            )}
          </div>
        </div>
        <div>
          <div aria-live="polite">
            {stage === 'play' && latest && <p className="font-display text-xl font-bold text-white">{tr(latest.name)}</p>}
            {stage === 'over' && <p className="font-display text-2xl font-bold text-white">{won ? tr('All clear, with {n} seconds left!', { n: left }) : tr('Time’s up. You missed {n}.', { n: DANGERS.length - found.length })}</p>}
          </div>
          {best !== null && <p className="mt-1 text-sm text-dim">{tr('Your best: {n} seconds left', { n: best })}</p>}
          {stage === 'over' && (
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" className="tm-btn tm-btn--solid" onClick={start}>{tr('Play again')}</button>
              <Link href="/plan" className="tm-btn">{tr('Make an emergency plan')}</Link>
            </div>
          )}
          <ul className="mt-5 divide-y divide-line">
            {listed.map((d) => (
              <li key={d.id} className="py-3">
                <p className={`font-medium ${found.includes(d.id) ? 'text-white' : 'text-brand-500'}`}>{tr(d.name)}{found.includes(d.id) ? '' : ` (${tr('missed')})`}</p>
                <p className="text-sm text-body">{tr(d.why)}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

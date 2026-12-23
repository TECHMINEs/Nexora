'use client';

import type { JSX } from 'react';
import React, { useEffect, useRef, useState } from 'react';
import { Copy, Plus, Trash2, Undo2, Wand2 } from 'lucide-react';
import { LengthField } from './Controls';
import { buildD, buildW, doors, levelName, levelsOf, placeRoom, ROOM, roomId, roomsFor, suggestPlan, type Design, type LevelKey, type Room, type RoomKind } from '@/lib/engines/design';
import { useTr } from '@/lib/i18n';
import { useUnits } from '@/lib/units';

const TONE: Partial<Record<RoomKind, string>> = { stair: 'var(--p-core)', lift: 'var(--p-core)', corridor: 'var(--p-corridor)', electrical: 'var(--p-service)', generator: 'var(--p-service)', bath: 'var(--p-service)', store: 'var(--p-service)', parking: 'var(--p-parking)' };
type Grip = 'move' | 'nw' | 'ne' | 'sw' | 'se';
const BTN = 'inline-flex min-h-11 items-center gap-2 border border-stroke px-3 text-sm font-bold text-white hover:border-white disabled:opacity-40';

/** Room editor for one floor at a time. Rooms snap to each other and to a 5 cm grid. */
export function FloorPlan({ design: d, problems, want, onLevel: setWant, onChange }: { design: Design; problems: Set<string>; want: LevelKey; onLevel: (l: LevelKey) => void; onChange: (d: Design) => void }): JSX.Element {
  const tr = useTr();
  const { len, area } = useUnits();
  const levels = levelsOf(d);
  const level = levels.includes(want) ? want : levels.find((l) => l !== 'B') ?? levels[0];
  const rooms = d.plans[level];
  const [picked, setPicked] = useState<string | null>(null);
  const room = rooms.find((r) => r.id === picked) ?? null;
  const [adding, setAdding] = useState<RoomKind>(roomsFor(d.use)[0]);
  const past = useRef<Design['plans'][]>([]);
  const [undos, setUndos] = useState(0);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ grip: Grip; x: number; y: number; room: Room; kept: boolean } | null>(null);
  useEffect(() => { setPicked(null); }, [level]);
  useEffect(() => { if (!roomsFor(d.use).includes(adding)) setAdding(roomsFor(d.use)[0]); }, [d.use, adding]);

  const W = buildW(d), D = buildD(d), f = Math.max(W, D) / 34, pad = f * 2.2;
  const remember = () => { past.current = [...past.current.slice(-29), d.plans]; setUndos(past.current.length); };
  const setRooms = (next: Room[]) => onChange({ ...d, plans: { ...d.plans, [level]: next } });
  const change = (next: Room[]) => { remember(); setRooms(next); };
  const undo = () => { const p = past.current.pop(); setUndos(past.current.length); if (p) onChange({ ...d, plans: p }); };

  const lines = (skip: string, axis: 'x' | 'y') => [0, axis === 'x' ? W : D, ...rooms.filter((r) => r.id !== skip).flatMap((r) => (axis === 'x' ? [r.x, r.x + r.w] : [r.y, r.y + r.d]))];
  const pull = (n: number, to: number[]) => { const near = to.map((t) => [Math.abs(t - n), t]).sort((a, b) => a[0] - b[0])[0]; return near && near[0] < f * 0.5 ? near[1] : n; };
  const at = (e: React.PointerEvent) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse()); return [p.x, p.y]; };
  const start = (grip: Grip, r: Room) => (e: React.PointerEvent) => { e.stopPropagation(); setPicked(r.id); const [x, y] = at(e); drag.current = { grip, x, y, room: r, kept: false }; (e.target as Element).setPointerCapture(e.pointerId); };
  const move = (e: React.PointerEvent) => {
    const s = drag.current;
    if (!s) return;
    const [x, y] = at(e), dx = x - s.x, dy = y - s.y, r = s.room;
    if (!s.kept) { if (Math.hypot(dx, dy) < f * 0.2) return; remember(); s.kept = true; }
    const xs = lines(r.id, 'x'), ys = lines(r.id, 'y');
    let next: Room;
    if (s.grip === 'move') {
      const l = pull(r.x + dx, xs), t = pull(r.y + dy, ys), rr = pull(r.x + r.w + dx, xs), b = pull(r.y + r.d + dy, ys);
      next = { ...r, x: l !== r.x + dx ? l : rr - r.w, y: t !== r.y + dy ? t : b - r.d };
    } else {
      const west = s.grip.includes('w'), north = s.grip.includes('n');
      const ex = Math.min(W, Math.max(0, pull((west ? r.x : r.x + r.w) + dx, xs))), ey = Math.min(D, Math.max(0, pull((north ? r.y : r.y + r.d) + dy, ys)));
      const x0 = west ? Math.min(ex, r.x + r.w - 0.6) : r.x, x1 = west ? r.x + r.w : Math.max(ex, r.x + 0.6);
      const y0 = north ? Math.min(ey, r.y + r.d - 0.6) : r.y, y1 = north ? r.y + r.d : Math.max(ey, r.y + 0.6);
      next = { ...r, x: x0, y: y0, w: x1 - x0, d: y1 - y0 };
    }
    setRooms(rooms.map((q) => (q.id === r.id ? placeRoom(d, next) : q)));
  };
  const end = () => { drag.current = null; };
  const edit = (patch: Partial<Room>) => room && change(rooms.map((q) => (q.id === room.id ? placeRoom(d, { ...q, ...patch }) : q)));
  const remove = () => { if (room) { change(rooms.filter((q) => q.id !== room.id)); setPicked(null); } };
  const add = (kind: RoomKind, like?: Room) => { const r = placeRoom(d, { id: roomId(), kind, w: like?.w ?? Math.min(3.5, W / 2), d: like?.d ?? Math.min(3.5, D / 2), x: like ? like.x + 0.5 : W / 4, y: like ? like.y + 0.5 : D / 4 }); change([...rooms, r]); setPicked(r.id); };
  const keys = (r: Room) => (e: React.KeyboardEvent) => {
    const k = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
    if (k) { e.preventDefault(); change(rooms.map((q) => (q.id === r.id ? placeRoom(d, e.shiftKey ? { ...q, w: q.w + k[0], d: q.d + k[1] } : { ...q, x: q.x + k[0], y: q.y + k[1] }) : q))); }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(); }
  };
  const free = Math.max(0, W * D - rooms.reduce((s, r) => s + r.w * r.d, 0));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap border border-line" role="group" aria-label={tr('Floor')}>
          {levels.map((l) => <button key={l} type="button" aria-pressed={l === level} onClick={() => setWant(l)} className={`min-h-11 px-4 text-sm font-bold ${l === level ? 'bg-white text-black' : 'bg-black text-dim hover:text-white'}`}>{tr(levelName(d, l))}</button>)}
        </div>
        <div className="flex gap-2">
          <button type="button" className={BTN} disabled={undos === 0} onClick={undo}><Undo2 className="h-4 w-4" aria-hidden />{tr('Undo')}</button>
          <button type="button" className={BTN} onClick={() => { change(suggestPlan(d, level)); setPicked(null); }}><Wand2 className="h-4 w-4" aria-hidden />{tr('Suggest a layout')}</button>
        </div>
      </div>
      <svg ref={svg} viewBox={`${-pad} ${-pad} ${W + pad * 2} ${D + pad * 2.4}`} className="block max-h-[72dvh] w-full select-none border border-line bg-black" onPointerDown={() => setPicked(null)} role="group" aria-label={tr('Floor plan. Use the arrow keys to move a room, and shift with the arrow keys to resize it.')}>
        <rect x={0} y={0} width={W} height={D} fill="var(--p-void)" />
        {[...rooms].sort((a, b) => Number(a.id === picked) - Number(b.id === picked)).map((r) => {
          const on = r.id === picked, wrong = problems.has(`room-${level}-${r.id}`);
          const name = tr(ROOM[r.kind].label), tall = r.d > r.w * 1.6 && r.w < name.length * f * 0.6;
          const run = tall ? r.d : r.w, rise = tall ? r.w : r.d;
          const fits = run > name.length * f * 0.56 && rise > f * 1.3, dims = `${len(r.w)} × ${len(r.d)}`;
          return (
            <g key={r.id}>
              <rect x={r.x} y={r.y} width={r.w} height={r.d} fill={TONE[r.kind] ?? 'var(--p-room)'} stroke={on || wrong ? 'rgb(var(--k-red))' : 'rgb(var(--k-dim))'} strokeWidth={f * (on ? 0.22 : wrong ? 0.16 : 0.08)}
                tabIndex={0} role="button" aria-pressed={on} aria-label={`${name}, ${dims}`} className="cursor-move touch-none outline-none focus-visible:[stroke:rgb(var(--k-red))]"
                onFocus={() => setPicked(r.id)} onKeyDown={keys(r)} onPointerDown={start('move', r)} onPointerMove={move} onPointerUp={end} onPointerCancel={end}><title>{`${name}, ${dims}`}</title></rect>
              {r.kind === 'stair' && Array.from({ length: Math.max(0, Math.floor((tall ? r.d : r.w) / 0.3) - 1) }, (_, i) => (r.d > r.w ? <line key={i} x1={r.x} x2={r.x + r.w} y1={r.y + (i + 1) * 0.3} y2={r.y + (i + 1) * 0.3} stroke="var(--p-tread)" strokeWidth={f * 0.05} className="pointer-events-none" /> : <line key={i} y1={r.y} y2={r.y + r.d} x1={r.x + (i + 1) * 0.3} x2={r.x + (i + 1) * 0.3} stroke="var(--p-tread)" strokeWidth={f * 0.05} className="pointer-events-none" />))}
              {fits && (
                <g transform={`translate(${r.x + r.w / 2} ${r.y + r.d / 2})${tall ? ' rotate(-90)' : ''}`} className="pointer-events-none" textAnchor="middle">
                  <text y={rise > f * 2.6 ? -f * 0.1 : f * 0.35} fontSize={f * 0.95} fontWeight="700" fill="rgb(var(--k-fg))" stroke={r.kind === 'stair' ? 'var(--p-core)' : 'none'} strokeWidth={f * 0.3} paintOrder="stroke">{name}</text>
                  {rise > f * 2.6 && run > dims.length * f * 0.42 && <text y={f * 0.95} fontSize={f * 0.75} fill="rgb(var(--k-body))" stroke={r.kind === 'stair' ? 'var(--p-core)' : 'none'} strokeWidth={f * 0.3} paintOrder="stroke" className="tabular-nums">{dims}</text>}
                </g>
              )}
            </g>
          );
        })}
        <rect x={0} y={0} width={W} height={D} fill="none" stroke="rgb(var(--k-fg))" strokeWidth={f * 0.28} className="pointer-events-none" />
        {(level === 'G' || level === 'S') && doors(d).map(([x, y], i) => <path key={i} d={`M${x - f * 0.8} ${y}h${f * 1.6}`} transform={i > 1 ? `rotate(90 ${x} ${y})` : undefined} stroke="rgb(var(--k-red))" strokeWidth={f * 0.42} className="pointer-events-none"><title>{tr('Way out')}</title></path>)}
        <text x={W / 2} y={D + f * 2} textAnchor="middle" fontSize={f * 0.85} fill="rgb(var(--k-dim))">{tr('Road side')}</text>
        {room && (['nw', 'ne', 'sw', 'se'] as const).map((c) => (
          <circle key={c} cx={c.includes('w') ? room.x : room.x + room.w} cy={c.includes('n') ? room.y : room.y + room.d} r={f * 0.62} fill="rgb(var(--k-red))" stroke="rgb(var(--k-bg))" strokeWidth={f * 0.1}
            className={`touch-none ${c === 'nw' || c === 'se' ? 'cursor-nwse-resize' : 'cursor-nesw-resize'}`} onPointerDown={start(c, room)} onPointerMove={move} onPointerUp={end} onPointerCancel={end} />
        ))}
      </svg>
      <p className="text-sm text-dim">{tr('Drag a room to move it and its corners to resize it.')} {free > 0.5 && tr('{a} on this floor has no room yet.', { a: area(free) })}</p>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="border border-line bg-black p-4">
          <label className="block text-sm font-medium text-body">{tr('Add a room')}
            <select value={adding} onChange={(e) => setAdding(e.target.value as RoomKind)} className="mt-1.5 h-11 w-full border border-line bg-black px-3 text-base text-white">
              {roomsFor(d.use).map((k) => <option key={k} value={k}>{tr(ROOM[k].label)}</option>)}
            </select>
          </label>
          <button type="button" className={`${BTN} mt-3`} onClick={() => add(adding)}><Plus className="h-4 w-4" aria-hidden />{tr('Add')}</button>
        </div>
        <div className="border border-line bg-black p-4">
          {!room ? <p className="text-base text-body">{tr('Select a room to change it.')}</p> : (
            <>
              <label className="block text-sm font-medium text-body">{tr('Selected room')}
                <select value={room.kind} onChange={(e) => edit({ kind: e.target.value as RoomKind })} className="mt-1.5 h-11 w-full border border-line bg-black px-3 text-base text-white">
                  {Array.from(new Set([room.kind, ...roomsFor(d.use)])).map((k) => <option key={k} value={k}>{tr(ROOM[k].label)}</option>)}
                </select>
              </label>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <LengthField key={`${room.id}w`} label="Width" value={room.w} min={0.6} max={W} onChange={(m) => edit({ w: m })} />
                <LengthField key={`${room.id}d`} label="Length" value={room.d} min={0.6} max={D} onChange={(m) => edit({ d: m })} />
              </div>
              <div className="mt-1 flex flex-wrap gap-2">
                <button type="button" className={BTN} onClick={() => add(room.kind, room)}><Copy className="h-4 w-4" aria-hidden />{tr('Copy')}</button>
                <button type="button" className={BTN} onClick={remove}><Trash2 className="h-4 w-4" aria-hidden />{tr('Remove')}</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

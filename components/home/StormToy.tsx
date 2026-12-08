'use client';

import { useTr } from '@/lib/i18n';
import React, { useEffect, useRef, useState } from 'react';
import { assess, EXAMPLE_INPUT, type ExposureLevel } from '@/lib/engines/assessment';
import { formatINR } from '@/lib/format';

const LEVELS: ExposureLevel[] = ['none', 'low', 'medium', 'high'];
const LOSS = LEVELS.map((flood) => assess({ ...EXAMPLE_INPUT, flood, cyclone: 'none', power: 'none', fire: 'none' }).outcomes[0]?.loss ?? 0);
const TEXT = ['Dry. Drag the cloud over the factory.', 'Water at the door.', 'Machines are getting wet.', 'The floor is underwater.'];
const H = 340;
const GROUND = 296;

/** Drag a storm cloud over a factory: rain floods it and the loss comes from the real model. */
export function StormToy(): JSX.Element {
  const tr = useTr();
  const ref = useRef<HTMLCanvasElement>(null);
  const [level, setLevel] = useState(0);

  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext('2d')!;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, frame = 0, last = 0, seen = -1, water = 0, held = false, flash = 0, lastBolt = -9999, bolt: number[][] = [];
    const cloud = { x: 60, y: 70, vx: 0, vy: 0, tx: 60, ty: 70 };
    let drops: { x: number; y: number; v: number }[] = [];
    let puffs: { x: number; y: number; a: number }[] = [];
    const fw = () => Math.min(330, W * 0.62);
    const fx = () => (W - fw()) / 2 + Math.min(60, W * 0.06);
    const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

    const resize = () => {
      W = canvas.clientWidth;
      const d = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = W * d;
      canvas.height = H * d;
      g.setTransform(d, 0, 0, d, 0, 0);
      cloud.tx = clamp(cloud.tx, 60, W - 60);
    };
    const strike = (now: number) => {
      if (now - lastBolt < 1200) return; // never strobe
      lastBolt = now;
      flash = 1;
      bolt = [[cloud.x, cloud.y + 30]];
      while (bolt[bolt.length - 1][1] < GROUND - 60) {
        const [x, y] = bolt[bolt.length - 1];
        bolt.push([x + (Math.random() - 0.5) * 46, y + 14 + Math.random() * 18]);
      }
    };

    const draw = (now: number) => {
      const dt = clamp((now - last) / 1000, 0, 0.04);
      last = now;
      // Spring the cloud towards the pointer
      cloud.vx += ((cloud.tx - cloud.x) * 70 - cloud.vx * 9) * dt;
      cloud.vy += ((cloud.ty - cloud.y) * 70 - cloud.vy * 9) * dt;
      cloud.x += cloud.vx * dt;
      cloud.y += cloud.vy * dt;
      if (held && Math.abs(cloud.vx) > 900) strike(now);

      const L = fx(), R = L + fw(), top = GROUND - 92;
      const over = cloud.x > L - 10 && cloud.x < R + 10;
      water = clamp(water + (over ? 0.16 : -0.1) * dt, 0, 1);
      const lv = water < 0.04 ? 0 : water < 0.36 ? 1 : water < 0.7 ? 2 : 3;
      if (lv !== seen) { seen = lv; setLevel(lv); }
      const wy = GROUND - water * 62;

      for (let i = 0; i < (calm ? 1 : 4); i++) drops.push({ x: cloud.x + (Math.random() - 0.5) * 110, y: cloud.y + 24, v: 380 + Math.random() * 160 });
      drops.forEach((d) => { d.y += d.v * dt; d.x -= cloud.vx * 0.04 * dt; });
      drops = drops.filter((d) => d.y < (d.x > L && d.x < R ? top + 8 : wy));
      if (!calm && water < 0.5 && Math.random() < dt * 5) puffs.push({ x: R - 34, y: top - 46, a: 0.4 });
      puffs.forEach((p) => { p.y -= 18 * dt; p.x += 14 * dt; p.a -= 0.15 * dt; });
      puffs = puffs.filter((p) => p.a > 0);

      g.clearRect(0, 0, W, H);
      g.fillStyle = `rgba(255,255,255,${0.1 * flash})`;
      g.fillRect(0, 0, W, H);
      puffs.forEach((p) => { g.fillStyle = `rgba(169,169,169,${p.a})`; g.beginPath(); g.arc(p.x, p.y, 7 + (0.4 - p.a) * 30, 0, 7); g.fill(); });

      // Factory
      g.fillStyle = '#171717'; g.strokeStyle = '#A9A9A9'; g.lineWidth = 2;
      g.fillRect(R - 46, top - 40, 24, 60); g.strokeRect(R - 46, top - 40, 24, 60);
      g.fillStyle = '#FF2626'; g.fillRect(R - 46, top - 30, 24, 7);
      const tooth = fw() / 4;
      g.beginPath(); g.moveTo(L, GROUND); g.lineTo(L, top);
      for (let i = 0; i < 3; i++) { g.lineTo(L + tooth * (i + 1), top - 34); g.lineTo(L + tooth * (i + 1), top); }
      g.lineTo(R, top); g.lineTo(R, GROUND); g.closePath();
      g.fillStyle = '#0E0E0E'; g.fill(); g.stroke();
      const n = Math.floor((fw() - 30) / 42);
      for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) {
        const y = top + 14 + r * 38;
        const lit = wy > y + 20 && water < 0.7;
        g.fillStyle = lit ? '#FFFFFF' : '#2E2E2E';
        g.globalAlpha = lit ? 0.85 : 1;
        g.fillRect(L + 18 + i * 42, y, 24, 18);
        g.globalAlpha = 1;
        g.fillStyle = '#0E0E0E'; g.fillRect(L + 29 + i * 42, y, 2, 18);
      }

      // Rain, lightning, water
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1.2; g.beginPath();
      drops.forEach((d) => { g.moveTo(d.x, d.y); g.lineTo(d.x, d.y - 11); });
      g.stroke();
      if (flash > 0) {
        g.strokeStyle = `rgba(255,38,38,${flash})`; g.lineWidth = 3; g.beginPath();
        bolt.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.stroke();
        flash = Math.max(0, flash - dt * 2.2);
      }
      g.fillStyle = '#171717'; g.fillRect(0, GROUND, W, H - GROUND);
      g.fillStyle = 'rgba(226,226,226,0.34)'; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, wy + (calm ? 0 : Math.sin(x / 32 + now / 420) * 3 * Math.min(1, water * 5)));
      g.lineTo(W, H); g.closePath(); if (water > 0.01) g.fill();

      // Cloud, leaning into its movement
      g.save(); g.translate(cloud.x, cloud.y); g.transform(1, 0, clamp(-cloud.vx / 2500, -0.35, 0.35), 1, 0, 0);
      const grad = g.createLinearGradient(0, -36, 0, 34);
      grad.addColorStop(0, '#E2E2E2'); grad.addColorStop(1, '#4D4D4D');
      g.fillStyle = grad; g.beginPath();
      [[-42, 8, 24], [-18, -10, 30], [16, -14, 33], [44, 6, 25], [4, 12, 24]].forEach(([x, y, r]) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); });
      g.fill(); g.restore();
      if (canvas.matches(':focus-visible') && !held) { g.strokeStyle = '#FF2626'; g.lineWidth = 2; g.strokeRect(cloud.x - 76, cloud.y - 54, 152, 96); }
      frame = requestAnimationFrame(draw);
    };

    const at = (e: PointerEvent) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const move = (x: number, y: number) => { cloud.tx = clamp(x, 60, W - 60); cloud.ty = clamp(y, 50, 130); };
    const onCloud = (x: number, y: number) => Math.abs(x - cloud.x) < 85 && Math.abs(y - cloud.y) < 60;
    const down = (e: PointerEvent) => { const [x, y] = at(e); if (onCloud(x, y)) { held = true; canvas.setPointerCapture(e.pointerId); } };
    const drag = (e: PointerEvent) => { const [x, y] = at(e); if (held) move(x, y); canvas.style.cursor = held ? 'grabbing' : onCloud(x, y) ? 'grab' : 'default'; };
    const up = () => { held = false; };
    const key = (e: KeyboardEvent) => {
      const step = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
      if (step) move(cloud.tx + step[0], cloud.ty + step[1]);
      else if (e.key === ' ') strike(performance.now());
      else return;
      e.preventDefault();
    };
    const dbl = () => strike(performance.now());
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', drag);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('keydown', key);
    canvas.addEventListener('dblclick', dbl);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    // Only run while on screen
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      if (e.isIntersecting) { last = performance.now(); frame = requestAnimationFrame(draw); }
    });
    io.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', drag);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('keydown', key);
      canvas.removeEventListener('dblclick', dbl);
    };
  }, []);

  return (
    <section className="overflow-hidden border border-line bg-card" aria-labelledby="storm-title">
      <div className="flex flex-wrap items-end justify-between gap-4 p-5 pb-0 sm:p-6 sm:pb-0">
        <div>
          <h2 id="storm-title" className="font-display text-2xl font-bold text-white">{tr('Bring the storm')}</h2>
          <p className="mt-1 text-base text-body" aria-live="polite">{tr(TEXT[level])}</p>
        </div>
        <p className="text-right">
          <span className="block font-display text-4xl font-bold tabular-nums text-brand-500">{formatINR(LOSS[level])}</span>
          <span className="text-sm text-dim">{tr('flood loss, example factory')}</span>
        </p>
      </div>
      <canvas ref={ref} tabIndex={0} role="application" aria-label="Storm cloud toy. Arrow keys move the cloud, space makes lightning."
        className="block w-full select-none outline-none" style={{ height: H, touchAction: 'pan-y' }} />
      <p className="border-t border-line px-5 py-3 text-sm text-dim sm:px-6">{tr('Shake the cloud for lightning. Move it away and the water drains.')}</p>
    </section>
  );
}

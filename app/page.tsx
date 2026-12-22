'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Chooser } from '@/components/home/Chooser';
import { MyBuilding } from '@/components/home/MyBuilding';
import { useBuilding } from '@/lib/buildings';
import { useTr } from '@/lib/i18n';
import { BOOKS, CHECKED } from '@/lib/rules';
import { formatDay } from '@/lib/format';

const BEFORE = [
  { href: '/design', title: 'Draw it to fit your plot', body: 'Set the plot, move the walls, arrange the rooms. In metres or feet.' },
  { href: '/rules', title: 'Check it against the rules', body: 'Gaps, floor area, height, room sizes, stairs and exits, each with its clause.' },
  { href: '/design', title: 'See what protection is worth', body: 'Compare the loss with and without a stronger frame, a higher floor or better drains.' },
  { href: '/design', title: 'Hand it to an architect', body: 'Print the brief, or download a drawing they can open in CAD.' },
];
const AFTER = [
  { href: '/assess', title: 'Know what you could lose', body: 'Flood, cyclone, earthquake, fire and long power cuts, for your own figures.' },
  { href: '/assess', title: 'Find the gap in your insurance', body: 'See what a claim would leave you to pay, and why.' },
  { href: '/actions', title: 'Get the fixes done', body: 'Give each job an owner, a date and a cost, and watch the estimate fall.' },
  { href: '/plan', title: 'Be ready on the day', body: 'An emergency plan for your kind of building, and this week’s weather for your town.' },
];
const ASKED = [
  ['Can I build from what Nexora draws?', 'No. It is a planning aid. A licensed architect and a structural engineer have to design and sign the building, and your authority has to approve it. Nexora gets you to that meeting better prepared.'],
  ['What if my city isn’t loaded?', 'National rules for rooms, stairs, exits and fire still apply, and you can type in the setbacks your municipality gives you. Nexora then checks your design against those.'],
  ['How right are the loss figures?', 'They are planning estimates. The damage shares behind them are simplified and have not been checked against real claims, so use them to compare choices, not to value a claim.'],
  ['Who can see what I enter?', 'Nobody. There are no accounts and no server. Everything stays in this browser, and you can download a backup. Only a town’s name and position leave it, to fetch the weather.'],
  ['What does it cost?', 'Nothing. It also works without internet once you have opened it, apart from new weather.'],
];

function List({ title, items }: { title: string; items: typeof BEFORE }): JSX.Element {
  const tr = useTr();
  return (
    <section>
      <h2 className="font-display text-2xl font-bold text-white">{tr(title)}</h2>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {items.map((x) => (
          <li key={x.title}><Link href={x.href} className="group flex items-center justify-between gap-4 py-4">
            <span><span className="block font-display text-lg font-bold text-white group-hover:text-brand-500">{tr(x.title)}</span><span className="block text-base text-body">{tr(x.body)}</span></span>
            <ArrowRight className="h-5 w-5 shrink-0 text-dim transition-transform group-hover:translate-x-1 group-hover:text-brand-500 motion-reduce:transition-none" aria-hidden />
          </Link></li>
        ))}
      </ul>
    </section>
  );
}

export default function HomePage(): JSX.Element {
  const tr = useTr();
  const { ready, site } = useBuilding();
  const returning = ready && !site.isExample;
  return (
    <div className="space-y-14 py-2 xl:py-6">
      {returning && <MyBuilding />}
      <Chooser heading={!returning} />

      <div className="grid gap-10 lg:grid-cols-2">
        <List title="Before you build" items={BEFORE} />
        <List title="Once it stands" items={AFTER} />
      </div>

      <section>
        <h2 className="font-display text-2xl font-bold text-white">{tr('Rules loaded so far')}</h2>
        <p className="mt-2 max-w-2xl text-base text-body">{tr('Read from the published documents and last checked on {d}. Each one says what is included and what is not.', { d: formatDay(CHECKED) })}</p>
        <ul className="mt-4 grid border-l border-t border-line sm:grid-cols-2 xl:grid-cols-4">
          {BOOKS.map((b) => <li key={b.id} className="border-b border-r border-line bg-card"><Link href={`/rules#${b.id}`} className="group block h-full p-4"><span className="block font-display text-base font-bold text-white group-hover:text-brand-500">{tr(b.id === 'blr' ? 'Bengaluru' : b.id === 'kol' ? 'Kolkata' : b.state)}</span><span className="block text-sm text-body">{b.cities.length > 2 ? tr('{a}, {b} and {n} more', { a: tr(b.cities[0]), b: tr(b.cities[1]), n: b.cities.length - 2 }) : b.year}</span></Link></li>)}
        </ul>
      </section>

      <section className="max-w-3xl">
        <h2 className="font-display text-2xl font-bold text-white">{tr('Before you rely on it')}</h2>
        <div className="mt-4 divide-y divide-line border-y border-line">
          {ASKED.map(([q, a]) => <details key={q} className="group py-1"><summary className="min-h-11 cursor-pointer py-3 text-base font-medium text-white hover:text-brand-500">{tr(q)}</summary><p className="pb-4 text-base leading-relaxed text-body">{tr(a)}</p></details>)}
        </div>
        <p className="mt-4 text-base text-body"><Link href="/learn" className="underline hover:text-white">{tr('Practise with your team')}</Link>, {tr('or')} <Link href="/methodology" className="underline hover:text-white">{tr('read how the model works')}</Link>.</p>
      </section>
    </div>
  );
}

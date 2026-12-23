'use client';

import type { JSX } from 'react';
import React from 'react';
import Link from 'next/link';
import { BLANK_INPUT, buildScenario, HAZARD_LABEL, type AssessedHazard, type AssessmentInput } from '@/lib/engines/assessment';
import { useTr } from '@/lib/i18n';
import { assumptions, sources } from '@/data';

const plainText = (value: string) => value
  .replace(/\s*\([^)]*§[^)]*\)/g, '')
  .replace(/(?:KD\s*)?§\d+(?:\.\d+)?/g, '')
  .replace(/\s{2,}/g, ' ')
  .trim();

// The table below is read from the model itself, so it can never disagree with the results page.
const WORST: AssessmentInput = { ...BLANK_INPUT, flood: 'high', cyclone: 'high', earthquake: 'high', power: 'high', fire: 'high', equipmentOnGround: true, waterlogging: true, weakRoof: true };
const READY: AssessmentInput = { ...WORST, equipmentOnGround: false, waterlogging: false, weakRoof: false, quakeSafe: true, fireTested: true, backupHours: 48 };
const share = (h: AssessedHazard, i: AssessmentInput) => {
  const s = buildScenario(h, i);
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  return [pct(s.damageRatios[0].ratio), pct(s.damageRatios[1].ratio), pct(s.inventory.lossFraction), s.downtimeDays.toFixed(1)];
};
const ROWS = (['flood', 'cyclone', 'earthquake', 'fire', 'power'] as const).map((h) => ({ h, worst: share(h, WORST), ready: share(h, READY) }));

const OWN = [
  ['Loss from an event', 'Damage to the building and what is in it, plus what each day shut costs you, extra running costs, clean-up and supplier delays. A home counts the cost of living somewhere else instead of lost income. The damage shares are in the table below.'],
  ['What insurance would pay', 'Your loss less what you pay first, up to the sum insured. Lost earnings start after your waiting days. If a business insures an item for well under its value, its claim is cut in proportion, as standard Indian fire policies do. The standard home policy does not do this.'],
  ['What each fix saves', 'Nexora changes that one answer, runs the whole estimate again, and shows the difference. That is why savings from several fixes do not add up.'],
  ['Earthquake level', 'Taken from the zone of the nearest town listed in IS 1893 (Part 1):2016. Zone II counts as low, III as medium, IV and V as high.'],
  ['Checks on a new design', 'Each figure in your drawing is compared with the rule book for the place you chose, and shows the clause it came from. Where a rule was not read, Nexora says so and asks you to find out.'],
  ['Protection in a new design', 'The design becomes the same set of answers an existing building gives. Nexora runs the estimate with and without each protection and shows the difference.'],
  ['Flood and cyclone levels', 'Suggested from daily weather for your area from 1996 to 2025, using the weather department’s classes for heavy rain and storm winds. Grid data smooths out the worst local bursts, so treat a suggestion as a minimum.'],
] as const;
const LIMITS = [
  'The damage shares are simplified planning assumptions. They have not been checked against real claims.',
  'It does not know your site’s height, its distance from a river, or how your building was made.',
  'It says what an event could cost, not how likely that event is.',
  'It does not design structures, foundations, wiring or plumbing, and it does not approve anything.',
  'It is not a valuation, an insurance quote or a claims decision. Check your policy with a licensed adviser.',
  'Official warnings and instructions always come first.',
];

export default function MethodologyPage(): JSX.Element {
  const tr = useTr();
  return (
    <div className="mx-auto max-w-4xl space-y-7">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink">{tr('How the model works')}</h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-body">{tr('What Nexora does with your figures, what it assumes, and where you should stop trusting it.')}</p>
      </div>
      <h2 className="font-display text-xl font-bold text-ink">{tr('Your own building')}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {OWN.map(([title, body]) => (
          <section key={title} className="border border-line bg-card p-5">
            <h3 className="font-display text-lg font-bold text-ink">{tr(title)}</h3>
            <p className="mt-2 text-base leading-relaxed text-body">{tr(body)}</p>
          </section>
        ))}
      </div>
      <section className="border border-line bg-card p-5">
        <h3 className="font-display text-lg font-bold text-ink">{tr('Share lost when an event is rated High')}</h3>
        <p className="mt-2 text-sm text-body">{tr('Each cell shows an unprepared site, then the same site with the fixes in place. Medium is about 70% of these figures and Low about 40%.')}</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[34rem] text-sm">
            <thead><tr className="border-b border-line text-left text-dim">{['Event', 'Building', 'Equipment', 'Contents', 'Days shut'].map((x) => <th key={x} className="py-2 pr-3 font-medium">{tr(x)}</th>)}</tr></thead>
            <tbody>{ROWS.map((r) => (
              <tr key={r.h} className="border-b border-line text-body"><th scope="row" className="py-2 pr-3 text-left font-medium text-white">{tr(HAZARD_LABEL[r.h])}</th>{r.worst.map((w, i) => <td key={i} className="py-2 pr-3 tabular-nums">{tr('{a}, then {b}', { a: w, b: r.ready[i] })}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>
      </section>
      <section className="border border-line bg-card p-5">
        <h3 className="font-display text-lg font-bold text-ink">{tr('What it cannot tell you')}</h3>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-base leading-relaxed text-body">{LIMITS.map((x) => <li key={x}>{tr(x)}</li>)}</ul>
      </section>

      <h2 className="font-display text-xl font-bold text-ink">{tr('The worked example')}</h2>
      <p className="max-w-3xl text-base leading-relaxed text-body">{tr('The two sample factories use a more detailed model with made-up records. Their scores compare hazards with each other; they are not probabilities. A fix lowers a loss there only once its evidence is recorded.')}</p>
      <details className="border border-line bg-card p-5">
        <summary className="cursor-pointer font-display text-base font-bold text-ink">{tr('Formulas in the worked example')}</summary>
        <div className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p><strong className="text-ink">Risk:</strong> hazard × exposure × vulnerability × criticality × (1 − verified mitigation), normalised to a score out of 100.</p>
          <p><strong className="text-ink">Business interruption:</strong> downtime × daily contribution, with separate extra expense and supply-chain terms.</p>
          <p><strong className="text-ink">Action priority:</strong> impact × likelihood × urgency × feasibility, scaled to 0–100.</p>
          <p><strong className="text-ink">Confidence:</strong> model metadata tracks source quality and verification method. Small samples and self-declared values lower confidence; they do not become precise because the UI displays a number.</p>
        </div>
      </details>
      <details className="border border-line bg-card p-5">
        <summary className="cursor-pointer font-display text-base font-bold text-ink">{tr('Assumptions in the worked example')}</summary>
        <p className="mt-3 text-sm text-muted-foreground">These values are planning assumptions in the sample model, not observed values for a real facility.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {assumptions.map((assumption) => (
            <div key={assumption.id} className="border border-line bg-black/40 p-4">
              <h3 className="font-display text-sm font-bold text-ink">{plainText(assumption.label)}</h3>
              <p className="mt-2 text-sm text-body">{plainText(assumption.value)}</p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{plainText(assumption.rationale)}</p>
            </div>
          ))}
        </div>
      </details>
      <details className="border border-line bg-card p-5">
        <summary className="cursor-pointer font-display text-base font-bold text-ink">{tr('Where the sample data comes from')}</summary>
        <p className="mt-3 text-sm text-muted-foreground">Several records imitate the format of official or partner data but are illustrative. A source with uncertain reuse rights is excluded from model outputs.</p>
        <ul className="mt-4 space-y-3">
          {sources.map((source) => (
            <li key={source.id} className="border border-line bg-black/40 p-4">
              <p className="font-display text-sm font-bold text-ink">{plainText(source.name)}</p>
              <p className="mt-1 text-xs capitalize text-muted-foreground">{source.authority} style · {source.licence === 'uncertain' ? 'reuse rights uncertain; excluded' : 'reuse rights recorded'}</p>
              {source.knownLimitations && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{plainText(source.knownLimitations)}</p>}
            </li>
          ))}
        </ul>
      </details>
      <Link href="/assess" className="tm-btn tm-btn--solid">{tr('Check a building')}</Link>
    </div>
  );
}

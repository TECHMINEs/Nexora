// The action list for a visitor's own building. Finishing an action changes the building's answers,
// so every estimate on the site follows; reopening it puts the old answers back. Pure.
import { assess, candidates, type AssessedHazard, type AssessmentInput } from './assessment';

export type ActionStatus = 'todo' | 'doing' | 'done';
export interface ActionItem {
  id: string; fixId: string | null; title: string; owner: string; due: string; cost: number;
  status: ActionStatus; doneOn: string; saved: number;
  /** The event the saving applies to. */
  savedOn: AssessedHazard | '';
  before: Partial<AssessmentInput>; after: Partial<AssessmentInput>;
}
export interface Worked { input: AssessmentInput; actions: ActionItem[] }

export const newAction = (id: string, title: string, fixId: string | null = null): ActionItem => ({
  id, fixId, title, owner: '', due: '', cost: 0, status: 'todo', doneOn: '', saved: 0, savedOn: '', before: {}, after: {},
});

const pick = (input: AssessmentInput, keys: string[]) =>
  Object.fromEntries(keys.map((k) => [k, input[k as keyof AssessmentInput]])) as Partial<AssessmentInput>;

/** Restores only the answers that still hold the value the action set, so later edits are never undone. */
function putBack(input: AssessmentInput, a: ActionItem): AssessmentInput {
  // Several safety jobs share one list, so take back only this one's entry.
  if (a.fixId?.startsWith('safety:')) return a.before.safety ? { ...input, safety: input.safety.filter((x) => x !== a.fixId!.slice(7)) } : input;
  const keys = Object.keys(a.before).filter((k) => input[k as keyof AssessmentInput] === a.after[k as keyof AssessmentInput]);
  return { ...input, ...Object.fromEntries(keys.map((k) => [k, a.before[k as keyof AssessmentInput]])) } as AssessmentInput;
}

export function setStatus<T extends Worked>(w: T, id: string, status: ActionStatus, today: string): T {
  const a = w.actions.find((x) => x.id === id);
  if (!a || a.status === status) return w;
  let input = w.input;
  let next: ActionItem = { ...a, status };
  if (status === 'done') {
    const fix = candidates(input).find((c) => c.id === a.fixId && c.when);
    const priced = fix && assess(input).fixes.find((f) => f.id === a.fixId);
    const point = a.fixId?.startsWith('safety:') ? a.fixId.slice(7) : null;
    const after: Partial<AssessmentInput> = fix ? fix.patch : point && !input.safety.includes(point) ? { safety: [...input.safety, point] } : {};
    next = { ...next, doneOn: today, before: pick(input, Object.keys(after)), after, saved: priced ? Math.max(priced.lossCut, priced.uninsuredCut) : 0, savedOn: priced ? priced.hazard : '' };
    input = { ...input, ...after };
  } else if (a.status === 'done') {
    input = putBack(input, a);
    next = { ...next, doneOn: '', before: {}, after: {}, saved: 0, savedOn: '' };
  }
  return { ...w, input, actions: w.actions.map((x) => (x.id === id ? next : x)) };
}

/** The most the owner would pay themselves in one event, before any finished action and now. */
export function progress(w: Worked): { before: number; now: number } {
  const worst = (i: AssessmentInput) => Math.max(0, ...assess(i).outcomes.map((o) => o.uninsured));
  const start = [...w.actions].reverse().filter((a) => a.status === 'done').reduce(putBack, w.input);
  return { before: worst(start), now: worst(w.input) };
}

export const isLate = (a: ActionItem, today: string): boolean => a.status !== 'done' && a.due !== '' && a.due < today;

/** Calendar file with one all-day entry, and a reminder the day before, for each open action with a due date. */
export function toCalendar(items: { id: string; title: string; owner: string; due: string }[], stamp: string): string {
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TECHMINES//Nexora//EN'];
  for (const a of items) {
    lines.push('BEGIN:VEVENT', `UID:${a.id}@nexora`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${a.due.replace(/-/g, '')}`,
      `SUMMARY:${esc(a.title)}`, ...(a.owner ? [`DESCRIPTION:${esc(a.owner)}`] : []),
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(a.title)}`, 'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT');
  }
  return [...lines, 'END:VCALENDAR', ''].join('\r\n');
}

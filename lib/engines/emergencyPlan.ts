import type { AssessedHazard, AssessmentInput } from './assessment';

export type PlanStage = 'now' | 'before' | 'during' | 'after';
export interface PlanTask { id: string; stage: PlanStage; text: string }

type Rule = [id: string, stage: PlanStage, text: string, when?: (i: AssessmentInput) => boolean];

const COMMON: Rule[] = [
  ['people', 'during', 'Get everyone to the assembly point and count them.'],
  ['official', 'during', 'Follow police, fire and district instructions over this plan.'],
  ['photos', 'after', 'Photograph all damage before cleaning up.'],
  ['insurer', 'after', 'Tell your insurer straight away and note the claim number.'],
  ['costs', 'after', 'Keep every bill, and record the days you were shut.'],
];

const RULES: Record<AssessedHazard, Rule[]> = {
  flood: [
    ['fl-raise', 'now', 'Plan how to raise machines and panels off the ground.', (i) => i.equipmentOnGround],
    ['fl-drain', 'now', 'Clear the drains and test a pump, because your site waterlogs.', (i) => i.waterlogging],
    ['fl-cover', 'now', 'Ask your insurer about storm and flood cover, which you don’t have.', (i) => !i.stfiCovered],
    ['fl-stock', 'before', 'Move stock and records off the floor.', (i) => i.stock > 0],
    ['fl-stop', 'before', 'Shut machines down in order, then switch off ground-level power.', (i) => i.equipmentOnGround],
    ['fl-out', 'during', 'Stay out of floodwater, and never touch wet electrical equipment.'],
    ['fl-elec', 'after', 'Have an electrician check everything before power goes back on.'],
  ],
  cyclone: [
    ['cy-roof', 'now', 'Have the roof sheets and fixings inspected and secured.', (i) => i.weakRoof],
    ['cy-supply', 'now', 'Build critical supplies up to two weeks.', (i) => i.supplierSharePct > 0 && i.supplierBufferDays < 14],
    ['cy-cover', 'now', 'Ask your insurer about storm and flood cover, which you don’t have.', (i) => !i.stfiCovered],
    ['cy-yard', 'before', 'Tie down or bring in everything loose in the yard.'],
    ['cy-home', 'before', 'Send staff home well before landfall.'],
    ['cy-in', 'during', 'Stay indoors away from windows. The calm eye is not the end.'],
    ['cy-wire', 'after', 'Keep clear of fallen wires and loose roofing.'],
  ],
  fire: [
    ['fi-test', 'now', 'Test alarms, hydrants and extinguishers.', (i) => !i.fireTested],
    ['fi-drill', 'now', 'Run a fire drill on every shift.'],
    ['fi-exit', 'before', 'Check each day that exits are clear and unlocked.'],
    ['fi-call', 'during', 'Raise the alarm, get out, and call 101 or 112.'],
    ['fi-back', 'during', 'Don’t go back inside for anything.'],
    ['fi-safe', 'after', 'Wait for the fire service to say the building is safe.'],
  ],
  power: [
    ['po-fuel', 'now', 'Extend your backup power to 48 hours.', (i) => i.backupHours < 48],
    ['po-run', 'now', 'Run the generator under load once a month.', (i) => i.backupHours > 0],
    ['po-list', 'before', 'List which machines get backup power first.', (i) => i.backupHours > 0],
    ['po-off', 'during', 'Switch machines off so they don’t surge when power returns.'],
    ['po-fumes', 'during', 'Run generators outdoors only, because the fumes can kill.', (i) => i.backupHours > 0],
    ['po-step', 'after', 'Restart machines one at a time.'],
  ],
};

export function emergencyPlan(hazard: AssessedHazard, input: AssessmentInput): PlanTask[] {
  const common = COMMON.map(([id, ...rest]) => [`${hazard}-${id}`, ...rest] as Rule);
  return [...RULES[hazard], ...common].filter((r) => !r[3] || r[3](input)).map(([id, stage, text]) => ({ id, stage, text }));
}

import type { AssessedHazard, AssessmentInput } from './assessment';
import { isHome, profileOf, type BuildingUse } from './uses';

export type PlanStage = 'now' | 'before' | 'during' | 'after';
export interface PlanTask { id: string; stage: PlanStage; text: string }

type Rule = [id: string, stage: PlanStage, text: string, when?: (i: AssessmentInput) => boolean];

const home = (i: AssessmentInput) => isHome(i.use);
const work = (i: AssessmentInput) => !isHome(i.use);
const is = (...uses: BuildingUse[]) => (i: AssessmentInput) => uses.includes(i.use);

const COMMON: Rule[] = [
  ['people', 'during', 'Get everyone to the assembly point and count them.', work],
  ['family', 'during', 'Meet at the place you agreed on and count everyone.', home],
  ['official', 'during', 'Follow police, fire and district instructions over this plan.'],
  ['photos', 'after', 'Photograph all damage before cleaning up.'],
  ['insurer', 'after', 'Tell your insurer straight away and note the claim number.'],
  ['costs', 'after', 'Keep every bill, and record the days you were shut.', work],
  ['rent', 'after', 'Keep every bill, including rent if you have to move out.', home],
];

// Whoever can't leave on their own comes first, whatever the event.
const PEOPLE: Rule[] = [
  ['patients', 'during', 'Move patients who can’t walk first, ward by ward, with their records.', is('hospital')],
  ['pupils', 'during', 'Teachers take the class register out and call every name.', is('school')],
  ['parents', 'after', 'Hand each child only to a known adult, and note who took them.', is('school')],
  ['guests', 'during', 'Check every room against tonight’s guest list.', is('hotel')],
  ['crowd', 'during', 'Stop the event calmly over the speakers and send people to the nearest exit.', is('hall')],
  ['neighbours', 'during', 'Knock on neighbours’ doors on the way down, and never use the lift.', is('flat', 'apartments')],
];

const RULES: Record<AssessedHazard, Rule[]> = {
  flood: [
    ['fl-raise', 'now', 'Plan how to raise machines and panels off the ground.', (i) => work(i) && i.equipmentOnGround],
    ['fl-meter', 'now', 'Have the electricity meter, inverter and sockets moved above flood level.', (i) => home(i) && i.equipmentOnGround],
    ['fl-drain', 'now', 'Clear the drains and test a pump, because your site waterlogs.', (i) => i.waterlogging],
    ['fl-cover', 'now', 'Ask your insurer about storm and flood cover, which you don’t have.', (i) => !i.stfiCovered],
    ['fl-bag', 'now', 'Pack a bag: papers, medicines, torch, charger, water and cash.', home],
    ['fl-stock', 'before', 'Move stock and records off the floor.', (i) => work(i) && i.stock > 0],
    ['fl-lift', 'before', 'Move papers, medicines and valuables to the highest floor.', home],
    ['fl-stop', 'before', 'Shut machines down in order, then switch off ground-level power.', (i) => work(i) && i.equipmentOnGround],
    ['fl-park', 'before', 'Move vehicles out of the basement.', is('apartments', 'flat', 'office', 'hotel', 'hospital')],
    ['fl-out', 'during', 'Stay out of floodwater, and never touch wet electrical equipment.'],
    ['fl-food', 'after', 'Throw away food and medicine that touched floodwater.', is('restaurant', 'hotel', 'hospital', 'shop', 'house', 'flat', 'apartments')],
    ['fl-elec', 'after', 'Have an electrician check everything before power goes back on.'],
  ],
  cyclone: [
    ['cy-roof', 'now', 'Have the roof sheets and fixings inspected and secured.', (i) => i.weakRoof],
    ['cy-supply', 'now', 'Build critical supplies up to two weeks.', (i) => i.supplierSharePct > 0 && i.supplierBufferDays < 14],
    ['cy-cover', 'now', 'Ask your insurer about storm and flood cover, which you don’t have.', (i) => !i.stfiCovered],
    ['cy-glass', 'now', 'Fit shutters or boards that cover your largest windows.'],
    ['cy-yard', 'before', 'Tie down or bring in everything loose outside.'],
    ['cy-home', 'before', 'Send staff home well before landfall.', (i) => work(i) && i.use !== 'hospital'],
    ['cy-water', 'before', 'Store drinking water and charge every phone and light.'],
    ['cy-in', 'during', 'Stay indoors away from windows. The calm eye is not the end.'],
    ['cy-wire', 'after', 'Keep clear of fallen wires and loose roofing.'],
  ],
  earthquake: [
    ['eq-check', 'now', 'Have a structural engineer check the frame.', (i) => !i.quakeSafe],
    ['eq-fix', 'now', 'Fix tall cupboards, racks and water heaters to the wall.'],
    ['eq-cover', 'now', 'Ask your insurer about earthquake cover, which you don’t have.', (i) => !i.quakeCovered],
    ['eq-gas', 'before', 'Make sure everyone can find the gas and power shut-offs.'],
    ['eq-drill', 'before', 'Practise drop, cover and hold on.'],
    ['eq-drop', 'during', 'Drop, get under a strong table and hold on until the shaking stops.'],
    ['eq-out', 'during', 'Then leave by the stairs and stand clear of buildings and wires.'],
    ['eq-gasoff', 'after', 'Shut off gas and power, and don’t light anything.'],
    ['eq-stay', 'after', 'Stay out until an engineer says the building is safe. Aftershocks come.'],
  ],
  fire: [
    ['fi-test', 'now', 'Test alarms, hydrants and extinguishers.', (i) => work(i) && !i.fireTested],
    ['fi-alarm', 'now', 'Fit smoke alarms and keep an extinguisher near the kitchen.', (i) => home(i) && !i.fireTested],
    ['fi-drill', 'now', 'Run a fire drill on every shift.', work],
    ['fi-family', 'now', 'Walk both ways out with everyone who lives here.', home],
    ['fi-exit', 'before', 'Check each day that exits are clear and unlocked.', work],
    ['fi-night', 'before', 'Turn off the gas cylinder and unplug heaters every night.', home],
    ['fi-call', 'during', 'Raise the alarm, get out, and call 101 or 112.'],
    ['fi-low', 'during', 'Stay low under smoke, and close doors behind you.'],
    ['fi-back', 'during', 'Don’t go back inside for anything.'],
    ['fi-safe', 'after', 'Wait for the fire service to say the building is safe.'],
  ],
  power: [
    ['po-life', 'now', 'List every patient who depends on power, and test their backup weekly.', is('hospital')],
    ['po-fuel', 'now', 'Extend your backup power to 48 hours.', (i) => work(i) && i.backupHours < 48],
    ['po-inverter', 'now', 'Get backup for lights, phones and any medical equipment.', (i) => home(i) && i.backupHours < 8],
    ['po-homerun', 'now', 'Test your backup for an hour once a month.', (i) => home(i) && i.backupHours > 0],
    ['po-run', 'now', 'Run the generator under load once a month.', (i) => work(i) && i.backupHours > 0],
    ['po-list', 'before', 'List what gets backup power first.', (i) => i.backupHours > 0],
    ['po-torch', 'before', 'Keep torches and power banks charged where you can find them in the dark.'],
    ['po-off', 'during', 'Switch machines off so they don’t surge when power returns.'],
    ['po-cold', 'during', 'Keep fridges and cold rooms shut.', is('restaurant', 'hotel', 'hospital', 'house', 'flat', 'shop')],
    ['po-fumes', 'during', 'Run generators outdoors only, because the fumes can kill.', (i) => i.backupHours > 0],
    ['po-step', 'after', 'Restart machines one at a time.'],
  ],
};

/** The checklist for one event, plus any safety point for this kind of building that isn't covered yet. */
export function emergencyPlan(hazard: AssessedHazard, input: AssessmentInput): PlanTask[] {
  const tag = (list: Rule[]) => list.map(([id, ...rest]) => [`${hazard}-${id}`, ...rest] as Rule);
  const gaps: Rule[] = hazard !== 'fire' ? [] : profileOf(input.use).safety
    .filter((p) => !input.safety.includes(p.id)).map((p) => [`safety-${p.id}`, 'now', `${p.job}.`]);
  const people = hazard === 'power' ? [] : tag(PEOPLE);
  return [...RULES[hazard], ...gaps, ...people, ...tag(COMMON)].filter((r) => !r[3] || r[3](input)).map(([id, stage, text]) => ({ id, stage, text }));
}

// What Nexora knows about each kind of building: what its contents are called, what a closure costs,
// and the safety questions that matter for the people inside. Pure data; the loss model reads none of it.

export type BuildingGroup = 'home' | 'business' | 'public';
export type BuildingUse =
  | 'house' | 'flat' | 'apartments'
  | 'shop' | 'office' | 'restaurant' | 'hotel' | 'warehouse' | 'factory'
  | 'hospital' | 'school' | 'hall';

/** A yes means the point is covered. A no becomes a suggested job. */
export interface SafetyPoint { id: string; ask: string; job: string; why: string }
export interface UseProfile {
  id: BuildingUse; group: BuildingGroup; label: string; about: string;
  equipment: string; stock: string; perDay: string; cover: string;
  /** Only a business that sells through suppliers and margins is asked about them. */
  trades: boolean;
  safety: SafetyPoint[];
}

export const GROUPS: { id: BuildingGroup; label: string; about: string }[] = [
  { id: 'home', label: 'Residential', about: 'A house, a flat or an apartment block' },
  { id: 'business', label: 'Commercial', about: 'Shops, offices, food, hotels, storage and industry' },
  { id: 'public', label: 'Public', about: 'Hospitals, schools and halls' },
];

const p = (id: string, ask: string, job: string, why: string): SafetyPoint => ({ id, ask, job, why });

const HOME_GAS = p('gas', 'The gas is turned off at the cylinder when not in use', 'Turn the gas off at the cylinder every night', 'A slow leak in a closed kitchen needs only one spark.');
const WIRING = p('wiring', 'An electrician has checked the wiring in the last five years', 'Have an electrician check the wiring and earthing', 'Old wiring and overloaded sockets are a common start for a fire.');
const EXITS = p('exits', 'Every exit is unlocked and clear while people are inside', 'Keep every exit unlocked and clear', 'People can’t use an exit that is locked or stacked with goods.');
const DRILL = p('drill', 'Everyone has practised getting out in the last year', 'Run a practice evacuation', 'People leave the way they came in unless they have practised another way.');
const KITCHEN = p('duct', 'The kitchen hood and duct are cleaned on a schedule', 'Clean the kitchen hood and duct on a schedule', 'Grease in the duct carries a pan fire through the building.');
const LIFT = p('lift', 'Lifts return to the ground and open when the power fails', 'Fit automatic rescue to every lift', 'It stops people being trapped when the supply fails.');

const TRADE = { perDay: 'Sales per day', cover: 'Lost earnings', trades: true };
const HOME = { perDay: 'Cost of living elsewhere, per day', cover: 'Rent while you are out', trades: false };

export const USES: UseProfile[] = [
  { id: 'house', group: 'home', label: 'Independent house', about: 'One family or a few, on its own plot', equipment: 'Appliances and electronics', stock: 'Furniture and belongings', ...HOME,
    safety: [HOME_GAS, WIRING,
      p('ways', 'There is a second way out of every bedroom floor', 'Plan a second way out of every bedroom floor', 'Smoke fills the staircase first.'),
      p('grille', 'Window grilles have at least one that opens from inside', 'Fit one opening grille on every floor', 'Fixed grilles stop thieves, and they stop you getting out.'),
      p('help', 'Someone is named to help children, elders or anyone who can’t move easily', 'Name who helps each person who can’t move easily', 'In the dark there is no time to decide.')] },
  { id: 'flat', group: 'home', label: 'Flat', about: 'One home inside a larger building', equipment: 'Appliances and electronics', stock: 'Furniture and belongings', ...HOME,
    safety: [HOME_GAS, WIRING,
      p('stairs', 'You know both staircases and have walked them down', 'Walk both staircases down with your family', 'Lifts must not be used in a fire or an earthquake.'),
      p('landing', 'The landing and stairs are free of shoes, bikes and cupboards', 'Clear the landing and stairs', 'Stored things burn, and they block everyone above you.'),
      p('structure', 'The society has had the structure checked if it is over 30 years old', 'Ask the society for a structural check', 'You can’t judge a building’s columns from inside a flat.')] },
  { id: 'apartments', group: 'home', label: 'Apartment block', about: 'The whole building, for a society or owner', equipment: 'Lifts, pumps and common equipment', stock: 'Common furniture and fittings', perDay: 'Rent or charges collected per day', cover: 'Lost rent or charges', trades: false,
    safety: [LIFT, EXITS, DRILL,
      p('hydrant', 'Pumps, hydrants and alarms were tested in the last six months', 'Test pumps, hydrants and alarms', 'Systems that are never run rarely start on the day.'),
      p('basement', 'The basement has pumps and a flood barrier', 'Give the basement pumps and a flood barrier', 'A basement can fill faster than people can leave it.')] },

  { id: 'shop', group: 'business', label: 'Shop or showroom', about: 'Anything sold over a counter', equipment: 'Fittings and equipment', stock: 'Goods in stock', ...TRADE,
    safety: [EXITS, WIRING,
      p('aisle', 'Goods never narrow the aisles or cover the exit', 'Mark the aisles and keep goods out of them', 'A crowd moves at the speed of its narrowest point.'),
      p('records', 'Sales and stock records are copied somewhere else every day', 'Copy your records off site every day', 'A claim needs proof of what you had.')] },
  { id: 'office', group: 'business', label: 'Office', about: 'Desk work, clinics without beds, studios', equipment: 'Computers and equipment', stock: 'Files and supplies', perDay: 'Income per day', cover: 'Lost earnings', trades: true,
    safety: [EXITS, DRILL, LIFT,
      p('backup', 'Data is backed up off site and restoring it has been tested', 'Test restoring your off-site backup', 'An untested backup is a guess.'),
      p('remote', 'Staff can work from elsewhere if the office is closed', 'Write a plan for working from elsewhere', 'It turns a closure into an inconvenience.')] },
  { id: 'restaurant', group: 'business', label: 'Restaurant or café', about: 'Cooking for the public', equipment: 'Kitchen equipment and furniture', stock: 'Food and supplies', ...TRADE,
    safety: [KITCHEN, EXITS,
      p('lpg', 'Cylinders are kept outside, upright, with a shut-off anyone can reach', 'Move cylinders outside and mark the shut-off', 'It keeps a kitchen fire from becoming an explosion.'),
      p('blanket', 'Staff can use a fire blanket and the right extinguisher', 'Train staff on fire blankets and extinguishers', 'Water on burning oil spreads it.')] },
  { id: 'hotel', group: 'business', label: 'Hotel or guest house', about: 'People sleeping in an unfamiliar place', equipment: 'Furniture and equipment', stock: 'Linen, food and supplies', ...TRADE,
    safety: [EXITS, DRILL, KITCHEN,
      p('roomalarm', 'Every bedroom has a smoke alarm and a map on the door', 'Fit alarms and door maps in every bedroom', 'Guests don’t know the building and may be asleep.'),
      p('guestlist', 'A printed guest list is updated every night', 'Print the guest list every night', 'Rescuers need to know who is missing.')] },
  { id: 'warehouse', group: 'business', label: 'Warehouse', about: 'Storing goods for yourself or others', equipment: 'Racks and handling equipment', stock: 'Goods stored', perDay: 'Income per day', cover: 'Lost earnings', trades: true,
    safety: [EXITS, WIRING,
      p('gap', 'Goods stay half a metre below the sprinklers or lights', 'Lower stacks to half a metre below sprinklers and lights', 'High stacks block the water and touch hot lamps.'),
      p('mixed', 'Chemicals, batteries and aerosols are stored apart', 'Store chemicals, batteries and aerosols apart', 'They change what a small fire becomes.')] },
  { id: 'factory', group: 'business', label: 'Factory or workshop', about: 'Making, repairing or processing', equipment: 'Machinery', stock: 'Stock', ...TRADE,
    safety: [EXITS, DRILL,
      p('stopping', 'There is a written order for shutting machines down', 'Write the order for shutting machines down', 'A rushed stop can do more damage than the storm.'),
      p('hotwork', 'Welding and cutting need a permit and a fire watch', 'Start a permit and fire watch for hot work', 'Sparks can smoulder for an hour before they show.')] },

  { id: 'hospital', group: 'public', label: 'Hospital or nursing home', about: 'Anywhere with beds for patients', equipment: 'Medical equipment', stock: 'Medicines and supplies', perDay: 'Income per day', cover: 'Lost earnings', trades: true,
    safety: [DRILL, LIFT,
      p('move', 'Every ward has a plan for moving patients who can’t walk', 'Plan how each ward moves patients who can’t walk', 'They can’t use the stairs on their own.'),
      p('oxygen', 'Oxygen has a marked shut-off for each ward, and staff know it', 'Mark the oxygen shut-off for each ward', 'Oxygen makes any fire burn far faster.'),
      p('critical', 'Critical care moves to backup power without a gap, and it is tested weekly', 'Test critical-care backup power weekly', 'Ventilators can’t wait for a generator to start.')] },
  { id: 'school', group: 'public', label: 'School or college', about: 'Classrooms, coaching centres, hostels', equipment: 'Equipment and furniture', stock: 'Books and supplies', perDay: 'Fees per day', cover: 'Lost fees', trades: false,
    safety: [EXITS, DRILL,
      p('assembly', 'There is a marked assembly point with a head count by class', 'Mark an assembly point and count by class', 'It shows within minutes if a child is missing.'),
      p('parents', 'Parents know how and where to collect children in an emergency', 'Tell parents how and where to collect children', 'A crowd at the gate blocks the fire engine.'),
      p('shelves', 'Cupboards and shelves are fixed to the wall', 'Fix cupboards and shelves to the wall', 'Falling furniture injures people even in a moderate earthquake.')] },
  { id: 'hall', group: 'public', label: 'Hall or place of worship', about: 'Large crowds for a few hours', equipment: 'Sound, lighting and furniture', stock: 'Supplies', perDay: 'Bookings per day', cover: 'Lost bookings', trades: false,
    safety: [EXITS, WIRING,
      p('count', 'The safe number of people is posted, and someone counts', 'Post the safe number of people and count them', 'Crowding causes deaths even without a fire.'),
      p('decor', 'Curtains, cloth and decoration are flame-resistant', 'Use flame-resistant curtains and decoration', 'Cloth lining carries fire across a hall in moments.')] },
];

const BY_ID = Object.fromEntries(USES.map((u) => [u.id, u])) as Record<BuildingUse, UseProfile>;
export const profileOf = (id: BuildingUse): UseProfile => BY_ID[id];
export const isUse = (v: unknown): v is BuildingUse => typeof v === 'string' && v in BY_ID;
export const isHome = (id: BuildingUse): boolean => BY_ID[id].group === 'home';

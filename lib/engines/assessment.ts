// Assessment of a visitor's own building: turns a short questionnaire into the inputs the existing
// risk, loss and insurance engines already accept. Pure; no storage or UI.
import type {
  Asset, Band, CoverageClass, Facility, FacilityId, HazardProfile, HazardType, LossComponents,
  Peril, PolicySchedule, Rupees, Scenario, VulnerabilityDriver,
} from '@/lib/types';
import { isHome, isUse, type BuildingUse } from './uses';
import { scenarioGap, usableProtection } from './insurance';
import { computeRisk } from './risk';
import { computeScenarioLoss, effectiveScenario } from './scenario';

export type ExposureLevel = 'none' | 'low' | 'medium' | 'high';
export type AssessedHazard = Extract<HazardType, 'flood' | 'cyclone' | 'earthquake' | 'power' | 'fire'>;

export interface AssessmentInput {
  name: string;
  use: BuildingUse;
  // Values in lakh rupees
  building: number; machinery: number; stock: number; revenuePerDay: number;
  marginPct: number;
  flood: ExposureLevel; cyclone: ExposureLevel; power: ExposureLevel; fire: ExposureLevel; earthquake: ExposureLevel;
  equipmentOnGround: boolean; waterlogging: boolean; weakRoof: boolean; fireTested: boolean; quakeSafe: boolean;
  backupHours: number; supplierSharePct: number; supplierBufferDays: number;
  insuredBuilding: number; insuredMachinery: number; insuredStock: number; insuredBi: number;
  deductible: number; biExcessDays: number; stfiCovered: boolean; quakeCovered: boolean;
  /** Safety points for this kind of building that the owner says are covered. */
  safety: string[];
}

export interface HazardOutcome {
  hazard: AssessedHazard; label: string; score: number; band: Band; downtimeDays: number;
  loss: Rupees; insured: Rupees; uninsured: Rupees; perilCovered: boolean;
  /** Part of the uninsured loss that exists only because the item is insured below its value. */
  averageCut: Rupees;
  components: LossComponents<Rupees>;
}
export interface AssessmentFix {
  id: string; title: string; detail: string; hazard: AssessedHazard;
  lossCut: Rupees; uninsuredCut: Rupees; patch: Partial<AssessmentInput>;
}
export interface AssessmentResult { outcomes: HazardOutcome[]; fixes: AssessmentFix[] }

export const EXAMPLE_INPUT: AssessmentInput = {
  name: 'Example workshop', use: 'factory',
  building: 400, machinery: 250, stock: 90, revenuePerDay: 8, marginPct: 30,
  flood: 'high', cyclone: 'medium', power: 'medium', fire: 'low', earthquake: 'none',
  equipmentOnGround: true, waterlogging: true, weakRoof: true, fireTested: false, quakeSafe: false,
  backupHours: 8, supplierSharePct: 60, supplierBufferDays: 5,
  insuredBuilding: 300, insuredMachinery: 180, insuredStock: 50, insuredBi: 40,
  deductible: 2, biExcessDays: 3, stfiCovered: false, quakeCovered: false, safety: [],
};

export const BLANK_INPUT: AssessmentInput = {
  name: '', use: 'house', building: 0, machinery: 0, stock: 0, revenuePerDay: 0, marginPct: 0,
  flood: 'none', cyclone: 'none', power: 'none', fire: 'none', earthquake: 'none',
  equipmentOnGround: false, waterlogging: false, weakRoof: false, fireTested: false, quakeSafe: false,
  backupHours: 0, supplierSharePct: 0, supplierBufferDays: 0,
  insuredBuilding: 0, insuredMachinery: 0, insuredStock: 0, insuredBi: 0,
  deductible: 0, biExcessDays: 0, stfiCovered: false, quakeCovered: false, safety: [],
};

const LEVELS: readonly ExposureLevel[] = ['none', 'low', 'medium', 'high'];
export const INTENSITY: Record<ExposureLevel, number> = { none: 0, low: 0.3, medium: 0.55, high: 0.8 };
export const HAZARD_LABEL: Record<AssessedHazard, string> = {
  flood: 'Flood', cyclone: 'Cyclone', earthquake: 'Earthquake', power: 'Power outage', fire: 'Fire',
};
const PERIL: Record<AssessedHazard, Peril> = {
  flood: 'stfi', cyclone: 'stfi', earthquake: 'earthquake', power: 'utility_failure', fire: 'fire_explosion',
};
export const HAZARDS: AssessedHazard[] = ['flood', 'cyclone', 'earthquake', 'power', 'fire'];
const ID = 'own-factory' as FacilityId; // not a seeded facility; the engines only compare ids
const SRC = ['S-ASSUMPTION'];
const SECTION = 'Own-building assessment';
const LAKH = 100_000;

/** Repairs anything read back from storage, or half-typed, into safe engine inputs. */
export function sanitizeInput(raw: unknown): AssessmentInput {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = { ...BLANK_INPUT };
  for (const key of Object.keys(BLANK_INPUT) as (keyof AssessmentInput)[]) {
    const base = BLANK_INPUT[key];
    const v = src[key];
    if (typeof base === 'number') {
      const max = key === 'marginPct' || key === 'supplierSharePct' ? 100 : 10_000_000;
      out[key] = typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : base;
    } else if (typeof base === 'boolean') {
      out[key] = v === true;
    } else if (key === 'safety') {
      out[key] = Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 20) : [];
    } else if (key === 'use') {
      // Everything saved before other kinds of building existed was a factory.
      out[key] = isUse(v) ? v : 'factory';
    } else if (key === 'name') {
      out[key] = typeof v === 'string' ? v.slice(0, 80) : '';
    } else {
      out[key] = LEVELS.includes(v as ExposureLevel) ? v : base;
    }
  }
  return out as unknown as AssessmentInput;
}

function buildFacility(i: AssessmentInput): Facility {
  // Only the fields the loss engine reads; the rest of Facility describes the sample dossiers.
  return {
    id: ID, revenuePerDay: i.revenuePerDay * LAKH, contributionMargin: i.marginPct / 100,
    criticalSupplier: { dependencyShare: i.supplierSharePct / 100, bufferDays: i.supplierBufferDays },
    sourceIds: SRC, assumptionIds: [], section: SECTION,
  } as unknown as Facility;
}

function buildAssets(i: AssessmentInput): Asset[] {
  const make = (id: string, category: Asset['category'], coverageClass: Asset['coverageClass'], lakh: number, exposedTo: HazardType[]): Asset => ({
    id, facilityId: ID, name: id, category, coverageClass, valueRupees: Math.round(lakh * LAKH), criticality: 5,
    zone: '', elevationM: 0, exposedTo, replacementLeadTimeDays: 0, sourceId: SRC[0], section: SECTION,
  });
  return [
    make('building', 'building', 'building', i.building, ['flood', 'cyclone', 'earthquake', 'fire']),
    make('machinery', 'machinery', 'machinery', i.machinery, i.equipmentOnGround ? ['flood', 'earthquake', 'power', 'fire'] : ['earthquake', 'power', 'fire']),
    make('stock', 'inventory', 'stock', i.stock, ['flood', 'cyclone', 'earthquake', 'fire']),
  ];
}

function buildProfile(h: AssessedHazard, i: AssessmentInput): HazardProfile {
  const d = (variable: string, conditionScore: number): VulnerabilityDriver => ({
    id: `${h}-${variable}`, variable, failureCondition: variable, weightLabel: 'High', conditionScore,
    evidenceSource: 'Visitor', section: SECTION,
  });
  const drivers: Record<AssessedHazard, VulnerabilityDriver[]> = {
    flood: [d('Equipment height', i.equipmentOnGround ? 1 : 0.2), d('Drainage', i.waterlogging ? 1 : 0.3)],
    cyclone: [d('Roof', i.weakRoof ? 1 : 0.3)],
    earthquake: [d('Structure', i.quakeSafe ? 0.2 : 1)],
    power: [d('Backup', 1 - Math.min(1, i.backupHours / 72))],
    fire: [d('Detection and suppression', i.fireTested ? 0.2 : 1)],
  };
  return {
    facilityId: ID, hazard: h, label: HAZARD_LABEL[h],
    hazardClass: h === 'power' ? 'infrastructure' : h === 'fire' ? 'chemical_industrial' : 'hydromet',
    intensity: INTENSITY[i[h]], intensityBasis: 'Visitor rating', criticality: 5,
    drivers: drivers[h], sourceIds: SRC, assumptionIds: [], section: SECTION,
  };
}

export function buildScenario(h: AssessedHazard, i: AssessmentInput): Scenario {
  const x = INTENSITY[i[h]];
  let b = 0, m = 0, stock = 0, downtime = 0, supplier = 0;
  if (h === 'flood') {
    const water = i.waterlogging ? 1.3 : 1;
    b = 0.04 * x; m = (i.equipmentOnGround ? 0.2 : 0.03) * x; stock = 0.4 * x * water;
    downtime = (i.equipmentOnGround ? 12 : 6) * x * water;
  } else if (h === 'cyclone') {
    b = 0.06 * x * (i.weakRoof ? 1.6 : 1); m = 0.03 * x; stock = 0.15 * x * (i.weakRoof ? 1.6 : 1);
    downtime = 8 * x; supplier = Math.round(18 * x);
  } else if (h === 'earthquake') {
    const shake = i.quakeSafe ? 0.3 : 1;
    b = 0.35 * x * shake; m = 0.15 * x * shake; stock = 0.15 * x * shake; downtime = 90 * x * shake;
  } else if (h === 'power') {
    downtime = Math.max(0, 72 * x - i.backupHours) / 24;
  } else {
    const spread = i.fireTested ? 0.35 : 1;
    b = 0.3 * x * spread; m = 0.4 * x * spread; stock = 0.5 * x * spread; downtime = 45 * x * spread;
  }
  const damage = (b * i.building + m * i.machinery) * LAKH;
  return {
    id: h, facilityId: ID, name: HAZARD_LABEL[h], hazard: h, peril: PERIL[h], description: '',
    damageRatios: [{ assetId: 'building', ratio: b }, { assetId: 'machinery', ratio: m }],
    inventory: { assetIds: ['stock'], lossFraction: stock }, downtimeDays: downtime, biBasis: 'contribution',
    extraExpense: Math.round(0.1 * i.revenuePerDay * LAKH * downtime), recovery: Math.round(0.1 * damage),
    supplierInterruptionDays: supplier, replayCaseId: null, sourceIds: SRC, assumptionIds: [], section: SECTION,
  };
}

function buildPolicy(i: AssessmentInput): PolicySchedule {
  const s = (coverageClass: CoverageClass, lakh: number) => ({
    coverageClass, covered: lakh > 0, sumInsured: Math.round(lakh * LAKH),
    deductible: coverageClass === 'bi' ? 0 : i.deductible * LAKH, perilSublimits: [],
    biTimeExcessDays: coverageClass === 'bi' ? i.biExcessDays : null, biIndemnityMonths: null,
    biBasisPerDay: coverageClass === 'bi' ? (i.revenuePerDay * LAKH * i.marginPct) / 100 : null,
  });
  return {
    id: 'own-policy', facilityId: ID, insurerLabel: '', policyType: '', renewalDate: '', exclusions: [],
    perilsCovered: ['fire_explosion', ...(i.stfiCovered ? (['stfi'] as const) : []), ...(i.quakeCovered ? (['earthquake'] as const) : [])],
    sections: [s('building', i.insuredBuilding), s('machinery', i.insuredMachinery), s('stock', i.insuredStock), s('bi', i.insuredBi)],
    extractionConfidence: 0, requiresAdviserReview: true, sourceId: SRC[0], assumptionIds: [], section: SECTION,
  };
}

export type InsuredItem = 'building' | 'machinery' | 'stock';
export type PolicyKind = 'griha' | 'sookshma' | 'laghu' | 'large';
export interface PolicyCheck {
  total: number; kind: PolicyKind;
  items: { item: InsuredItem; value: number; insured: number; payShare: number }[];
}

/**
 * Which standard Indian fire policy the site falls under, and the share of a claim each item would be paid.
 * Bharat Sookshma (up to 5 crore at one location) and Bharat Laghu (up to 50 crore) waive underinsurance up
 * to 15%; beyond that a claim is cut in proportion. Larger policies are treated as having no waiver.
 * Bharat Griha Raksha, the standard home policy, waives underinsurance completely.
 */
export function checkPolicy(i: AssessmentInput): PolicyCheck {
  const total = i.building + i.machinery + i.stock;
  const kind: PolicyKind = isHome(i.use) ? 'griha' : total <= 500 ? 'sookshma' : total <= 5000 ? 'laghu' : 'large';
  const enough = kind === 'griha' ? 0 : kind === 'large' ? 1 : 0.85;
  const row = (item: InsuredItem, value: number, insured: number) => {
    const ratio = value > 0 ? insured / value : 1;
    return { item, value, insured, payShare: ratio >= enough ? 1 : ratio };
  };
  return { total, kind, items: [row('building', i.building, i.insuredBuilding), row('machinery', i.machinery, i.insuredMachinery), row('stock', i.stock, i.insuredStock)] };
}

function outcomesFor(i: AssessmentInput): HazardOutcome[] {
  const facility = buildFacility(i);
  const assets = buildAssets(i);
  const policy = buildPolicy(i);
  const share = new Map<string, number>(checkPolicy(i).items.map((x) => [x.item, x.payShare]));
  return HAZARDS.filter((h) => i[h] !== 'none').map((h) => {
    const risk = computeRisk(buildProfile(h, i), assets, []);
    const loss = computeScenarioLoss(facility, assets, effectiveScenario(buildScenario(h, i), facility, [], 'gross', null));
    const gap = scenarioGap(policy, loss);
    const c = loss.components;
    // Underinsurance scales the claim before the excess and the policy limit apply.
    let averageCut = 0;
    for (const r of gap.rows) {
      const pay = share.get(r.coverageClass) ?? 1;
      if (pay === 1) continue;
      const section = policy.sections.find((s) => s.coverageClass === r.coverageClass);
      averageCut += r.usableProtection.value - usableProtection(section, r.exposure.value * pay, PERIL[h], gap.perilCovered, loss.effective.downtimeDays);
    }
    return {
      hazard: h, label: HAZARD_LABEL[h], score: risk.Rnorm.value, band: risk.band,
      downtimeDays: loss.effective.downtimeDays, loss: loss.total.value,
      insured: gap.totals.protection.value - averageCut, uninsured: gap.totals.gap.value + averageCut, averageCut, perilCovered: gap.perilCovered,
      components: {
        physical: c.physical.value, inventory: c.inventory.value, bi: c.bi.value,
        extraExpense: c.extraExpense.value, recovery: c.recovery.value, supplyChain: c.supplyChain.value,
      },
    };
  }).sort((a, b) => b.loss - a.loss);
}

type Candidate = Pick<AssessmentFix, 'id' | 'title' | 'detail' | 'patch'> & { when: boolean };

export function candidates(i: AssessmentInput): Candidate[] {
  // Items with no cover at all are left alone: buying a new section is a separate decision.
  const full = (insured: number, value: number) => (insured > 0 ? Math.max(insured, value) : insured);
  return [
    { id: 'raise', title: 'Raise critical equipment', detail: isHome(i.use) ? 'Move the meter board, inverter and appliances above flood level.' : 'Move panels and machines above flood level.', when: i.equipmentOnGround, patch: { equipmentOnGround: false } },
    { id: 'drain', title: 'Fix site drainage', detail: 'Clear drains and add a tested pump.', when: i.waterlogging, patch: { waterlogging: false } },
    { id: 'roof', title: 'Strengthen the roof', detail: 'Secure sheets and fixings before cyclone season.', when: i.weakRoof, patch: { weakRoof: false } },
    { id: 'backup', title: 'Extend backup power to 48 hours', detail: 'Hold enough fuel to run through a two-day outage.', when: i.backupHours < 48, patch: { backupHours: 48 } },
    { id: 'fire', title: 'Test fire detection and suppression', detail: 'Prove that alarms, hydrants and extinguishers work.', when: !i.fireTested, patch: { fireTested: true } },
    { id: 'buffer', title: 'Hold 14 days of critical supplies', detail: 'Keep running while supply routes are closed.', when: i.supplierBufferDays < 14, patch: { supplierBufferDays: 14 } },
    { id: 'sums', title: 'Insure everything for its full value', detail: 'An item insured for too little has its claim cut in proportion.', when: checkPolicy(i).items.some((x) => x.insured > 0 && x.payShare < 1),
      patch: { insuredBuilding: full(i.insuredBuilding, i.building), insuredMachinery: full(i.insuredMachinery, i.machinery), insuredStock: full(i.insuredStock, i.stock) } },
    { id: 'bi', title: isHome(i.use) ? 'Add cover for rent' : 'Add cover for lost earnings', detail: isHome(i.use) ? 'Pays for somewhere else to live. This adds 90 days of it.' : 'Pays your margin while you are shut. This adds 90 days of it.', when: i.insuredBi === 0 && i.revenuePerDay * i.marginPct > 0, patch: { insuredBi: Math.round((90 * i.revenuePerDay * i.marginPct) / 100) } },
    { id: 'stfi', title: 'Add storm and flood cover', detail: 'Your answers say storm and flood are not insured.', when: !i.stfiCovered, patch: { stfiCovered: true } },
    { id: 'quake', title: 'Strengthen the building for earthquakes', detail: 'Have a structural engineer check and strengthen the frame.', when: i.earthquake !== 'none' && !i.quakeSafe, patch: { quakeSafe: true } },
    { id: 'quakecover', title: 'Add earthquake cover', detail: 'Your answers say earthquakes are not insured.', when: i.earthquake !== 'none' && !i.quakeCovered, patch: { quakeCovered: true } },
  ];
}

export function assess(raw: AssessmentInput): AssessmentResult {
  const input = sanitizeInput(raw);
  const outcomes = outcomesFor(input);
  const fixes: AssessmentFix[] = [];
  // Each fix is priced by re-running the whole model with that one answer changed.
  for (const c of candidates(input)) {
    if (!c.when) continue;
    const after = outcomesFor({ ...input, ...c.patch });
    let best: AssessmentFix | null = null;
    for (const o of outcomes) {
      const n = after.find((a) => a.hazard === o.hazard)!;
      const lossCut = o.loss - n.loss;
      const uninsuredCut = o.uninsured - n.uninsured;
      if (Math.max(lossCut, uninsuredCut) > Math.max(0, best?.lossCut ?? 0, best?.uninsuredCut ?? 0)) {
        best = { id: c.id, title: c.title, detail: c.detail, patch: c.patch, hazard: o.hazard, lossCut, uninsuredCut };
      }
    }
    if (best) fixes.push(best);
  }
  fixes.sort((a, b) => Math.max(b.lossCut, b.uninsuredCut) - Math.max(a.lossCut, a.uninsuredCut));
  return { outcomes, fixes };
}

/** The event that leaves the owner paying most, when that isn't the one with the largest loss. */
export function biggestBill(outcomes: readonly HazardOutcome[]): HazardOutcome | null {
  const top = [...outcomes].sort((a, b) => b.uninsured - a.uninsured)[0];
  return top && top.uninsured > 0 && top.hazard !== outcomes[0].hazard ? top : null;
}

/** The affordable set of fixes that leaves the least uninsured loss, added up across all events. */
export function bestPlan(input: AssessmentInput, fixes: readonly AssessmentFix[], costs: Record<string, number>, budget: number): string[] {
  const priced = fixes.filter((f) => costs[f.id] > 0);
  let best: string[] = [];
  let bestKey = [Infinity, Infinity];
  for (let m = 0; m < 1 << priced.length; m++) {
    const set = priced.filter((_, n) => m & (1 << n));
    const cost = set.reduce((s, f) => s + costs[f.id], 0);
    if (cost > budget) continue;
    const left = outcomesFor(sanitizeInput(Object.assign({}, input, ...set.map((f) => f.patch)))).reduce((s, o) => s + o.uninsured, 0);
    if (left < bestKey[0] || (left === bestKey[0] && cost < bestKey[1])) {
      bestKey = [left, cost];
      best = set.map((f) => f.id);
    }
  }
  return best;
}

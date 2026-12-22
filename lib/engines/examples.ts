// Example answers for each kind of building, so "Load example" always shows something the visitor recognises.
import { EXAMPLE_INPUT, type AssessmentInput } from './assessment';
import { isHome, profileOf, type BuildingUse } from './uses';

// Name, then lakh rupees: building, equipment, stock, per day; margin %; then insured building, equipment, stock, earnings
type Row = [string, number, number, number, number, number, number, number, number, number];
const ROWS: Record<BuildingUse, Row> = {
  house: ['Example house', 60, 6, 9, 0.02, 100, 40, 0, 5, 0], flat: ['Example flat', 55, 5, 7, 0.02, 100, 0, 0, 0, 0],
  apartments: ['Example apartments', 900, 40, 5, 0.6, 100, 600, 0, 0, 0], shop: ['Example shop', 80, 10, 45, 0.6, 20, 50, 5, 25, 0],
  office: ['Example office', 150, 45, 3, 0.8, 40, 120, 30, 0, 0], restaurant: ['Example restaurant', 70, 35, 4, 0.5, 35, 50, 25, 0, 0],
  hotel: ['Example hotel', 500, 90, 12, 2.2, 40, 350, 50, 0, 0], warehouse: ['Example warehouse', 220, 30, 350, 0.9, 45, 150, 20, 200, 0],
  factory: ['Example workshop', 400, 250, 90, 8, 30, 300, 180, 50, 40], hospital: ['Example hospital', 700, 450, 35, 5, 35, 500, 300, 0, 60],
  school: ['Example school', 450, 40, 6, 0.8, 100, 300, 0, 0, 0], hall: ['Example hall', 250, 30, 2, 0.4, 100, 150, 0, 0, 0],
};
export function exampleFor(use: BuildingUse): AssessmentInput {
  const [name, building, machinery, stock, revenuePerDay, marginPct, insuredBuilding, insuredMachinery, insuredStock, insuredBi] = ROWS[use];
  const trades = profileOf(use).trades, home = isHome(use);
  return {
    ...EXAMPLE_INPUT, name, use, building, machinery, stock, revenuePerDay, marginPct, insuredBuilding, insuredMachinery, insuredStock, insuredBi, earthquake: 'medium',
    weakRoof: use !== 'flat' && use !== 'apartments' && use !== 'hospital', equipmentOnGround: use !== 'flat',
    supplierSharePct: trades ? EXAMPLE_INPUT.supplierSharePct : 0, supplierBufferDays: trades ? EXAMPLE_INPUT.supplierBufferDays : 0,
    backupHours: home ? 3 : 8, deductible: home ? 0.05 : 0.5, biExcessDays: home ? 0 : 3,
  };
}

/** The visitor's display units. Saved workout weights and measurements stay in kg/cm. */
export type UnitSystem = 'metric' | 'imperial';
export const UNIT_LABELS: Record<UnitSystem, string> = { metric: 'kg/cm', imperial: 'lb/in' };
const KG_TO_LB = 2.2046226218;
const CM_TO_IN = 1 / 2.54;

export function weightUnit(units: UnitSystem) { return units === 'metric' ? 'kg' : 'lb'; }
export function lengthUnit(units: UnitSystem) { return units === 'metric' ? 'cm' : 'in'; }
export function toDisplayWeight(kg: number, units: UnitSystem) { return units === 'metric' ? kg : kg * KG_TO_LB; }
export function toDisplayLength(cm: number, units: UnitSystem) { return units === 'metric' ? cm : cm * CM_TO_IN; }
/** Convert a typed weight to the canonical kg value, avoiding long decimal artefacts in saved JSON. */
export function fromDisplayWeight(value: number, units: UnitSystem) {
  const kg = units === 'metric' ? value : value / KG_TO_LB;
  return Math.round(kg * 10000) / 10000;
}
/** Convert a typed body measurement to the canonical cm value. */
export function fromDisplayLength(value: number, units: UnitSystem) {
  const cm = units === 'metric' ? value : value / CM_TO_IN;
  return Math.round(cm * 100) / 100;
}
export function formatWeight(kg: number, units: UnitSystem = 'metric') {
  return `${Math.round(toDisplayWeight(kg, units) * 100) / 100} ${weightUnit(units)}`;
}

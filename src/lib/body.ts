import { supabase } from '@/integrations/supabase/client';
import { dayKey } from '@/lib/progress';
import { fromDisplayLength, fromDisplayWeight, lengthUnit, toDisplayLength, toDisplayWeight, weightUnit, type UnitSystem } from '@/lib/units';

export const METRICS = [
  { key: 'weight', label: 'Weight', unit: 'kg', min: 20, max: 400 },
  { key: 'waist', label: 'Waist', unit: 'cm', min: 20, max: 300 },
  { key: 'chest', label: 'Chest', unit: 'cm', min: 20, max: 300 },
  { key: 'hips', label: 'Hips', unit: 'cm', min: 20, max: 300 },
] as const;
export type MetricKey = (typeof METRICS)[number]['key'];
export type MeasurementValues = Record<MetricKey, number | null>;
export type Measurement = MeasurementValues & { id: string; date: string };
export type MeasurementForm = Record<MetricKey, string> & { date: string };
export const EMPTY_FORM: MeasurementForm = { date: '', weight: '', waist: '', chest: '', hips: '' };

export function measurementUnit(key: MetricKey, units: UnitSystem) { return key === 'weight' ? weightUnit(units) : lengthUnit(units); }
/** Convert a stored kg/cm value to the units shown on screen. */
export function displayMeasurement(value: number, key: MetricKey, units: UnitSystem) {
  return key === 'weight' ? toDisplayWeight(value, units) : toDisplayLength(value, units);
}
export function formatMeasurement(value: number, key: MetricKey, units: UnitSystem = 'metric') {
  return `${Math.round(displayMeasurement(value, key, units) * 10) / 10} ${measurementUnit(key, units)}`;
}
/** Preserve an unfinished form entry when the visitor changes units. */
export function convertMeasurementText(text: string, key: MetricKey, from: UnitSystem, to: UnitSystem) {
  const clean = text.trim().replace(',', '.');
  if (!clean || !/^\d+(\.\d)?$/.test(clean)) return text;
  const value = Number(clean);
  const canonical = key === 'weight' ? fromDisplayWeight(value, from) : fromDisplayLength(value, from);
  return String(Math.round(displayMeasurement(canonical, key, to) * 10) / 10);
}

// ---- Rules (plain functions, covered by src/test/features.test.ts) ----

/** Checks what was typed. Returns the numbers to save, or the message to show. */
export function readMeasurement(form: MeasurementForm, today: Date, units: UnitSystem = 'metric'): { ok: true; date: string; values: MeasurementValues } | { ok: false; error: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) return { ok: false, error: 'Choose the date of the measurement.' };
  if (form.date > dayKey(today)) return { ok: false, error: 'The date cannot be in the future.' };
  const values: MeasurementValues = { weight: null, waist: null, chest: null, hips: null };
  for (const metric of METRICS) {
    const text = form[metric.key].trim().replace(',', '.');
    if (!text) continue;
    if (!/^\d+(\.\d)?$/.test(text)) return { ok: false, error: `${metric.label} must be a number with at most one decimal place.` };
    const value = Number(text);
    const min = Math.round(displayMeasurement(metric.min, metric.key, units) * 10) / 10;
    const max = Math.round(displayMeasurement(metric.max, metric.key, units) * 10) / 10;
    if (value < min || value > max) return { ok: false, error: `${metric.label} must be between ${min} and ${max} ${measurementUnit(metric.key, units)}.` };
    values[metric.key] = metric.key === 'weight' ? Math.round(fromDisplayWeight(value, units) * 100) / 100 : fromDisplayLength(value, units);
  }
  if (METRICS.every(m => values[m.key] === null)) return { ok: false, error: 'Enter at least one measurement.' };
  return { ok: true, date: form.date, values };
}
/** The entries that have a value for one measurement, oldest first. */
export function metricSeries(entries: Measurement[], key: MetricKey) {
  return entries.filter(e => e[key] !== null).map(e => ({ date: e.date, value: e[key] as number })).sort((a, b) => a.date.localeCompare(b.date));
}
/** Latest value minus the first recorded value, or null until there are two entries. */
export function metricChange(entries: Measurement[], key: MetricKey) {
  const series = metricSeries(entries, key);
  const first = series[0]; const last = series.at(-1);
  if (!first || !last || series.length < 2) return null;
  return Math.round((last.value - first.value) * 10) / 10;
}

// ---- Saved data (one entry per date; each visitor only reaches their own rows) ----

/** The most recent entries (up to one year of daily entries), newest first. */
export async function fetchMeasurements(): Promise<Measurement[]> {
  const { data, error } = await supabase.from('body_measurements').select('id, measured_on, weight_kg, waist_cm, chest_cm, hips_cm, weight_kg_precise, waist_cm_precise, chest_cm_precise, hips_cm_precise').order('measured_on', { ascending: false }).limit(366);
  if (error) throw error;
  return data.map(r => ({ id: r.id, date: r.measured_on, weight: r.weight_kg_precise ?? r.weight_kg, waist: r.waist_cm_precise ?? r.waist_cm, chest: r.chest_cm_precise ?? r.chest_cm, hips: r.hips_cm_precise ?? r.hips_cm }));
}
export async function saveMeasurement(date: string, values: MeasurementValues) {
  // Keep the original one-decimal columns in sync for an older open app, while new reads use the precise columns.
  const round1 = (value: number | null) => value === null ? null : Math.round(value * 10) / 10;
  const { error } = await supabase.from('body_measurements').upsert({
    measured_on: date,
    weight_kg: round1(values.weight), waist_cm: round1(values.waist), chest_cm: round1(values.chest), hips_cm: round1(values.hips),
    weight_kg_precise: values.weight, waist_cm_precise: values.waist, chest_cm_precise: values.chest, hips_cm_precise: values.hips,
  }, { onConflict: 'user_id,measured_on' });
  if (error) throw error;
}
export async function deleteMeasurement(id: string) {
  const { error } = await supabase.from('body_measurements').delete().eq('id', id);
  if (error) throw error;
}

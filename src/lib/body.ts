import { supabase } from '@/integrations/supabase/client';
import { dayKey } from '@/lib/progress';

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

// ---- Rules (plain functions, covered by src/test/features.test.ts) ----

/** Checks what was typed. Returns the numbers to save, or the message to show. */
export function readMeasurement(form: MeasurementForm, today: Date): { ok: true; date: string; values: MeasurementValues } | { ok: false; error: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) return { ok: false, error: 'Choose the date of the measurement.' };
  if (form.date > dayKey(today)) return { ok: false, error: 'The date cannot be in the future.' };
  const values: MeasurementValues = { weight: null, waist: null, chest: null, hips: null };
  for (const metric of METRICS) {
    const text = form[metric.key].trim().replace(',', '.');
    if (!text) continue;
    if (!/^\d+(\.\d)?$/.test(text)) return { ok: false, error: `${metric.label} must be a number with at most one decimal place.` };
    const value = Number(text);
    if (value < metric.min || value > metric.max) return { ok: false, error: `${metric.label} must be between ${metric.min} and ${metric.max} ${metric.unit}.` };
    values[metric.key] = value;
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
  const { data, error } = await supabase.from('body_measurements').select('id, measured_on, weight_kg, waist_cm, chest_cm, hips_cm').order('measured_on', { ascending: false }).limit(366);
  if (error) throw error;
  return data.map(r => ({ id: r.id, date: r.measured_on, weight: r.weight_kg, waist: r.waist_cm, chest: r.chest_cm, hips: r.hips_cm }));
}
export async function saveMeasurement(date: string, values: MeasurementValues) {
  const { error } = await supabase.from('body_measurements').upsert({ measured_on: date, weight_kg: values.weight, waist_cm: values.waist, chest_cm: values.chest, hips_cm: values.hips }, { onConflict: 'user_id,measured_on' });
  if (error) throw error;
}
export async function deleteMeasurement(id: string) {
  const { error } = await supabase.from('body_measurements').delete().eq('id', id);
  if (error) throw error;
}

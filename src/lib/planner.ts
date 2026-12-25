import { supabase } from '@/integrations/supabase/client';

// Weekday numbers run Monday = 0 to Sunday = 6.
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export type PlanEntry = { weekday: number; routineId: string };

// ---- Rules (plain functions, covered by src/test/features.test.ts) ----

export function weekdayIndex(date: Date) { return (date.getDay() + 6) % 7; }

/** The next days (starting today) that have at least one planned routine. Deleted routines are skipped. */
export function upcomingWorkouts<T extends { id: string }>(plan: PlanEntry[], routines: T[], today: Date, days = 7) {
  const result: { date: Date; label: string; routines: T[] }[] = [];
  for (let offset = 0; offset < days; offset += 1) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    const weekday = weekdayIndex(date);
    const planned = routines.filter(r => plan.some(p => p.weekday === weekday && p.routineId === r.id));
    if (planned.length) result.push({ date, label: offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : WEEKDAYS[weekday] ?? '', routines: planned });
  }
  return result;
}

// ---- Saved data (each visitor only reaches their own rows) ----

export async function fetchPlan(): Promise<PlanEntry[]> {
  const { data, error } = await supabase.from('planned_workouts').select('weekday, routine_id').order('weekday').order('created_at').order('routine_id');
  if (error) throw error;
  return data.map(r => ({ weekday: r.weekday, routineId: r.routine_id }));
}
export async function planRoutine(entry: PlanEntry) {
  const { error } = await supabase.from('planned_workouts').insert({ weekday: entry.weekday, routine_id: entry.routineId });
  if (error) throw error;
}
export async function unplanRoutine(entry: PlanEntry) {
  const { error } = await supabase.from('planned_workouts').delete().eq('weekday', entry.weekday).eq('routine_id', entry.routineId);
  if (error) throw error;
}

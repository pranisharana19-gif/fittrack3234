import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import type { WorkoutExercise } from '@/lib/exercises';

export type LoggedExercise = { name: string; group: string; sets: number; reps: number };
export type Session = { id: string; routineName: string; exercises: LoggedExercise[]; totalSets: number; completedAt: string };
export type Activity = { completedAt: string; totalSets: number };
export const REST_CHOICES = [30, 60, 90, 120];
export const PAGE_SIZE = 20;

// ---- Rules (plain functions, covered by src/test/progress.test.ts) ----

/** The calendar day of a date in the visitor's own time zone, e.g. 2026-12-24. */
export function dayKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
/** Days in a row with at least one workout. The streak stays alive until a whole day is missed. */
export function currentStreak(dates: Date[], today: Date) {
  const days = new Set(dates.map(dayKey));
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(cursor))) { streak += 1; cursor.setDate(cursor.getDate() - 1); }
  return streak;
}
/** Monday 00:00 of the week that contains today. */
export function startOfWeek(today: Date) {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}
export function weekSummary(activity: Activity[], today: Date) {
  const start = startOfWeek(today).getTime();
  const thisWeek = activity.filter(a => new Date(a.completedAt).getTime() >= start);
  return { workouts: thisWeek.length, sets: thisWeek.reduce((total, a) => total + a.totalSets, 0) };
}
/** Only the sets that were really completed are logged, never more than the routine planned. */
export function completedExercises(planned: WorkoutExercise[], done: Record<number, number>): LoggedExercise[] {
  return planned.map(p => ({ name: p.exercise.name, group: p.exercise.group, sets: Math.min(Math.max(done[p.exercise.id] ?? 0, 0), p.sets), reps: p.reps })).filter(e => e.sets > 0);
}
export function restRemaining(endsAt: number, now: number) { return Math.max(0, Math.ceil((endsAt - now) / 1000)); }
export function formatClock(seconds: number) { return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`; }

// ---- Saved data (each visitor only reaches their own rows) ----

export async function logSession(routineId: string, routineName: string, exercises: LoggedExercise[]) {
  const totalSets = exercises.reduce((total, e) => total + e.sets, 0);
  if (!totalSets) throw new Error('Complete at least one set before finishing.');
  const { error } = await supabase.from('workout_sessions').insert({ routine_id: routineId, routine_name: routineName, exercises: exercises as unknown as NonNullable<Json>, total_sets: totalSets });
  if (error) throw error;
}
export async function deleteSession(id: string) {
  const { error } = await supabase.from('workout_sessions').delete().eq('id', id);
  if (error) throw error;
}
/** One page of the history, newest first, plus the total number of logged workouts. */
export async function fetchSessions(offset: number) {
  const { data, error, count } = await supabase.from('workout_sessions').select('id, routine_name, exercises, total_sets, completed_at', { count: 'exact' }).order('completed_at', { ascending: false }).order('id').range(offset, offset + PAGE_SIZE - 1);
  if (error) throw error;
  const sessions: Session[] = data.map(r => ({ id: r.id, routineName: r.routine_name, exercises: r.exercises as unknown as LoggedExercise[], totalSets: r.total_sets, completedAt: r.completed_at }));
  return { sessions, total: count ?? sessions.length, offset };
}
/** Dates and set totals from the last year: enough for the weekly total and the streak. */
export async function fetchActivity(): Promise<Activity[]> {
  const since = new Date(); since.setDate(since.getDate() - 366);
  const { data, error } = await supabase.from('workout_sessions').select('completed_at, total_sets').gte('completed_at', since.toISOString()).order('completed_at', { ascending: false }).order('id').limit(1000);
  if (error) throw error;
  return data.map(r => ({ completedAt: r.completed_at, totalSets: r.total_sets }));
}

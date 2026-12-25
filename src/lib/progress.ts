import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import type { WorkoutExercise } from '@/lib/exercises';
import { changeOffline, dropChange, readPending } from '@/lib/local-store';
import { fromDisplayWeight, toDisplayWeight, weightUnit, type UnitSystem } from '@/lib/units';

/** weights holds the kg used in each completed set; null means no weight was entered for that set. */
export type LoggedExercise = { name: string; group: string; sets: number; reps: number; weights?: (number | null)[] };
export type Best = { name: string; group: string; bestKg: number; bestReps: number | null; achievedAt: string; lastKg: number; sessions: number };
export type Lift = { date: string; kg: number };
export type WeekRow = { weekStart: string; workouts: number; sets: number };
export const MAX_WEIGHT = 1000;
export const WEEKS_SHOWN = 8;
export type Session = { id: string; routineName: string; exercises: LoggedExercise[]; totalSets: number; completedAt: string; notes: string };
export const MAX_NOTE_LENGTH = 1000;
export function validateWorkoutNote(text: string) {
  return text.trim().length > MAX_NOTE_LENGTH ? `Keep your note to ${MAX_NOTE_LENGTH} characters or fewer.` : null;
}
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
export function completedExercises(planned: WorkoutExercise[], done: Record<number, number>, weights: Record<number, (number | null)[]> = {}): LoggedExercise[] {
  return planned.map(p => {
    const sets = Math.min(Math.max(done[p.exercise.id] ?? 0, 0), p.sets);
    const logged: LoggedExercise = { name: p.exercise.name, group: p.exercise.group, sets, reps: p.reps };
    // One weight per completed set. Exercises done without any weight keep no weights list.
    const used = Array.from({ length: sets }, (_, i) => weights[p.exercise.id]?.[i] ?? null);
    if (used.some(kg => kg !== null)) logged.weights = used;
    return logged;
  }).filter(e => e.sets > 0);
}
/** Reads the weight box in the chosen units and returns the canonical kg value. */
export function readWeight(text: string, units: UnitSystem = 'metric'): { kg: number | null } | { error: string } {
  const clean = text.trim().replace(',', '.');
  if (!clean) return { kg: null };
  const value = Number(clean);
  const min = units === 'metric' ? 0.01 : 0.03;
  const max = units === 'metric' ? MAX_WEIGHT : Math.floor(toDisplayWeight(MAX_WEIGHT, units) * 100) / 100;
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(clean) || value < min || value > max) return { error: `Enter a weight from ${min} to ${max} ${weightUnit(units)}, or leave it blank.` };
  return { kg: fromDisplayWeight(value, units) };
}
/** The heaviest weight used in one logged exercise, or null when no weight was entered. */
export function topWeight(exercise: LoggedExercise) {
  const used = (exercise.weights ?? []).filter((kg): kg is number => kg !== null && kg > 0);
  return used.length ? Math.max(...used) : null;
}
/** The exercises in a finished workout whose heaviest weight beats the best one so far. */
export function newRecords(logged: LoggedExercise[], bests: Best[]) {
  return logged.flatMap(e => {
    const kg = topWeight(e);
    const best = bests.find(b => b.name === e.name)?.bestKg ?? 0;
    return kg !== null && kg > best ? [{ name: e.name, kg }] : [];
  });
}
/** From lifts in date order (oldest first), keeps each one that set a new personal best, with its gain. */
export function recordHistory(lifts: Lift[]) {
  let best = 0;
  return lifts.flatMap(lift => {
    if (lift.kg <= best) return [];
    const record = { ...lift, gain: best ? Math.round((lift.kg - best) * 100) / 100 : null };
    best = lift.kg;
    return [record];
  });
}
/** One point per day (the heaviest lift that day), oldest first, for the chart. */
export function dailyBest(lifts: Lift[]) {
  const days = new Map<string, number>();
  for (const lift of lifts) days.set(lift.date, Math.max(days.get(lift.date) ?? 0, lift.kg));
  return [...days].map(([date, kg]) => ({ date, kg })).sort((a, b) => a.date.localeCompare(b.date));
}
/** Compare the latest day's heaviest set with the first day in the displayed history. */
export function liftSummary(lifts: Lift[]) {
  const days = dailyBest(lifts);
  const first = days[0]; const latest = days.at(-1);
  if (!first || !latest) return null;
  return { firstKg: first.kg, latestKg: latest.kg, changeKg: Math.round((latest.kg - first.kg) * 10000) / 10000, days: days.length };
}
/** Adds to each week (newest first) how many more or fewer workouts it had than the week before it. */
export function weekChanges(weeks: WeekRow[]) {
  return weeks.map((week, index) => { const before = weeks[index + 1]; return { ...week, change: before ? week.workouts - before.workouts : null }; });
}
export function restRemaining(endsAt: number, now: number) { return Math.max(0, Math.ceil((endsAt - now) / 1000)); }
export function formatClock(seconds: number) { return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`; }

// ---- Saved data (each visitor only reaches their own rows) ----

export async function logSession(routineId: string, routineName: string, exercises: LoggedExercise[], notes = '') {
  const invalid = validateWorkoutNote(notes);
  if (invalid) throw new Error(invalid);
  const totalSets = exercises.reduce((total, e) => total + e.sets, 0);
  if (!totalSets) throw new Error('Complete at least one set before finishing.');
  const { error } = await supabase.from('workout_sessions').insert({ routine_id: routineId, routine_name: routineName, exercises: exercises as unknown as NonNullable<Json>, total_sets: totalSets, notes: notes.trim() });
  if (error) throw error;
}
/** Save first on this device with one stable ID and timestamp. Retrying an uncertain upload cannot duplicate it. */
export async function finishSession(routineId: string, routineName: string, exercises: LoggedExercise[], notes = '') {
  const invalid = validateWorkoutNote(notes);
  if (invalid) throw new Error(invalid);
  const totalSets = exercises.reduce((total, e) => total + e.sets, 0);
  if (!totalSets) throw new Error('Complete at least one set before finishing.');
  const { data } = await supabase.auth.getSession();
  const ownerId = data.session?.user.id;
  if (!ownerId) throw new Error('Open your personal space online before saving a workout offline.');
  const session: Session = { id: crypto.randomUUID(), routineName, exercises, totalSets, notes: notes.trim(), completedAt: new Date().toISOString() };
  changeOffline({ id: session.id, type: 'create', session, routineId, ownerId });
  if (navigator.onLine) await syncPendingChanges();
  return { session, queued: readPending().some(c => c.id === session.id) };
}
export async function saveSessionNotes(id: string, notes: string) {
  const invalid = validateWorkoutNote(notes);
  if (invalid) throw new Error(invalid);
  const { error } = await supabase.from('workout_sessions').update({ notes: notes.trim() }).eq('id', id).select('id').single();
  if (error) throw error;
}
export async function deleteSession(id: string) {
  const { error } = await supabase.from('workout_sessions').delete().eq('id', id);
  if (error) throw error;
}
let syncing = false;
/** Sends the changes made offline, oldest first. A change leaves the waiting list only after Lovable Cloud accepts it. */
export async function syncPendingChanges() {
  if (syncing) return { synced: 0, waiting: readPending().length };
  syncing = true;
  let synced = 0;
  try {
    const blocked = new Set<string>();
    for (const change of readPending()) {
      if (blocked.has(change.id)) continue;
      try {
        if (change.type === 'create') {
          const { data } = await supabase.auth.getSession();
          if (data.session?.user.id !== change.ownerId) { blocked.add(change.id); continue; }
          const s = change.session;
          // ON CONFLICT DO NOTHING: an upload accepted before a lost response is not inserted twice or overwritten.
          const { error } = await supabase.from('workout_sessions').upsert({ id: s.id, user_id: change.ownerId, routine_id: change.routineId, routine_name: s.routineName, exercises: s.exercises as unknown as NonNullable<Json>, total_sets: s.totalSets, completed_at: s.completedAt, notes: s.notes }, { onConflict: 'id', ignoreDuplicates: true });
          if (error) throw error;
        } else if (change.type === 'remove') await deleteSession(change.id); else await saveSessionNotes(change.id, change.notes);
      } catch (error) {
        // PGRST116 means the workout no longer exists, so its note edit has nothing to update. Anything else is retried later.
        if (change.type === 'create' || (error as { code?: string } | null)?.code !== 'PGRST116') { blocked.add(change.id); continue; }
      }
      // If storage becomes unavailable during acknowledgement, keep the durable entry for a safe retry.
      try { dropChange(change.id, change); } catch { break; }
      synced += 1;
    }
  } finally { syncing = false; }
  return { synced, waiting: readPending().length };
}
/** One page of the history, newest first, plus the total number of logged workouts. */
export async function fetchSessions(offset: number) {
  const { data, error, count } = await supabase.from('workout_sessions').select('id, routine_name, exercises, total_sets, completed_at, notes', { count: 'exact' }).order('completed_at', { ascending: false }).order('id').range(offset, offset + PAGE_SIZE - 1);
  if (error) throw error;
  const sessions: Session[] = data.map(r => ({ id: r.id, routineName: r.routine_name, exercises: r.exercises as unknown as LoggedExercise[], totalSets: r.total_sets, completedAt: r.completed_at, notes: r.notes }));
  return { sessions, total: count ?? sessions.length, offset };
}
/** Dates and set totals from the last year: enough for the weekly total and the streak. */
export async function fetchActivity(): Promise<Activity[]> {
  const since = new Date(); since.setDate(since.getDate() - 366);
  const { data, error } = await supabase.from('workout_sessions').select('completed_at, total_sets').gte('completed_at', since.toISOString()).order('completed_at', { ascending: false }).order('id').limit(1000);
  if (error) throw error;
  return data.map(r => ({ completedAt: r.completed_at, totalSets: r.total_sets }));
}
/** Best and latest weight for every exercise that has a weight logged, most recently trained first. */
export async function fetchBests(): Promise<Best[]> {
  const { data, error } = await supabase.from('personal_bests').select('exercise_name, muscle_group, best_kg, best_reps, achieved_at, last_kg, sessions').order('last_at', { ascending: false }).order('exercise_name').limit(200);
  if (error) throw error;
  return data.flatMap(r => r.exercise_name && r.best_kg !== null && r.achieved_at ? [{ name: r.exercise_name, group: r.muscle_group ?? '', bestKg: r.best_kg, bestReps: r.best_reps, achievedAt: r.achieved_at, lastKg: r.last_kg ?? r.best_kg, sessions: r.sessions ?? 1 }] : []);
}
/** The heaviest weight of one exercise in each of its last 100 workouts, oldest first. */
export async function fetchLifts(name: string): Promise<Lift[]> {
  const { data, error } = await supabase.from('exercise_lifts').select('completed_at, top_kg').eq('exercise_name', name).order('completed_at', { ascending: false }).order('session_id').limit(100);
  if (error) throw error;
  return data.flatMap(r => r.completed_at && r.top_kg !== null ? [{ date: dayKey(new Date(r.completed_at)), kg: r.top_kg }] : []).reverse();
}
/** Workouts and sets for each of the last weeks (Monday to Sunday in the visitor's time zone), newest first. */
export async function fetchWeeks(): Promise<WeekRow[]> {
  const { data, error } = await supabase.rpc('weekly_workout_summary', { tz: Intl.DateTimeFormat().resolvedOptions().timeZone, week_count: WEEKS_SHOWN });
  if (error) throw error;
  return data.map(r => ({ weekStart: r.week_start, workouts: r.workouts, sets: r.sets }));
}

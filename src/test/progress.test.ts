import { describe, expect, it } from 'vitest';
import { completedExercises, currentStreak, dailyBest, formatClock, liftSummary, newRecords, readWeight, recordHistory, restRemaining, topWeight, weekChanges, type Best } from '@/lib/progress';
import { weekSummary } from '@/lib/progress';
import { formatWeight } from '@/lib/units';
import type { Exercise } from '@/lib/exercises';
const exercise: Exercise = { id: 1, name: 'Test press', group: 'Chest', muscles: [], equipment: [], image: '', description: '', license: '', licenseUrl: '', author: '' };
const day = (d: number, h = 12) => new Date(2026, 11, d, h);
describe('FitTrack progress rules', () => {
 it('compares daily heaviest weights chronologically, including decreases rather than only records', () => {
  expect(liftSummary([{ date: '2026-12-22', kg: 35 }, { date: '2026-12-01', kg: 40 }, { date: '2026-12-01', kg: 42.5 }, { date: '2026-12-15', kg: 50 }])).toEqual({ firstKg: 42.5, latestKg: 35, changeKg: -7.5, days: 3 });
 });
 it('handles no weights and a single logged day without inventing progress', () => {
  expect(liftSummary([])).toBeNull();
  expect(liftSummary([{ date: '2026-12-01', kg: 20 }])).toEqual({ firstKg: 20, latestKg: 20, changeKg: 0, days: 1 });
 });
 it('shows increases and unchanged weights in the chosen display units', () => {
  const summary = liftSummary([{ date: '2026-12-01', kg: 20 }, { date: '2026-12-02', kg: 25 }]);
  expect(summary?.changeKg).toBe(5);
  expect(formatWeight(summary!.changeKg, 'imperial')).toBe('11.02 lb');
  expect(liftSummary([{ date: '2026-12-01', kg: 20 }, { date: '2026-12-02', kg: 20 }])?.changeKg).toBe(0);
 });
 it('counts days in a row ending today', () => { expect(currentStreak([day(24), day(23), day(23, 8), day(22), day(20)], day(24, 22))).toBe(3); });
 it('keeps the streak alive when today has no workout yet', () => { expect(currentStreak([day(23), day(22)], day(24))).toBe(2); });
 it('ends the streak after a missed day', () => { expect(currentStreak([day(22), day(21)], day(24))).toBe(0); expect(currentStreak([], day(24))).toBe(0); });
 it('totals workouts and sets from Monday of this week', () => {
  // 24 Dec 2026 is a Thursday, so the week starts on Monday 21 Dec.
  const activity = [{ completedAt: day(24).toISOString(), totalSets: 9 }, { completedAt: day(21, 0).toISOString(), totalSets: 6 }, { completedAt: day(20, 23).toISOString(), totalSets: 5 }];
  expect(weekSummary(activity, day(24))).toEqual({ workouts: 2, sets: 15 });
 });
 it('logs only completed sets and never more than planned', () => {
  const planned = [{ exercise, sets: 3, reps: 12 }, { exercise: { ...exercise, id: 2, name: 'Test curl', group: 'Arms' }, sets: 4, reps: 10 }, { exercise: { ...exercise, id: 3 }, sets: 2, reps: 8 }];
  expect(completedExercises(planned, { 1: 2, 2: 9 })).toEqual([{ name: 'Test press', group: 'Chest', sets: 2, reps: 12 }, { name: 'Test curl', group: 'Arms', sets: 4, reps: 10 }]);
 });
 it('counts the rest down to zero and shows it as minutes and seconds', () => { expect(restRemaining(90_000, 0)).toBe(90); expect(restRemaining(90_000, 89_100)).toBe(1); expect(restRemaining(90_000, 95_000)).toBe(0); expect(formatClock(90)).toBe('1:30'); expect(formatClock(5)).toBe('0:05'); });
 it('logs the weight of each completed set and leaves weights out when none was entered', () => {
  const planned = [{ exercise, sets: 3, reps: 12 }, { exercise: { ...exercise, id: 2, name: 'Test curl', group: 'Arms' }, sets: 2, reps: 10 }];
  expect(completedExercises(planned, { 1: 2, 2: 2 }, { 1: [40, null, 60], 2: [null, null] })).toEqual([{ name: 'Test press', group: 'Chest', sets: 2, reps: 12, weights: [40, null] }, { name: 'Test curl', group: 'Arms', sets: 2, reps: 10 }]);
 });
 it('accepts a blank weight or 0.01 to 1000 kg with up to two decimals', () => {
  expect(readWeight('')).toEqual({ kg: null }); expect(readWeight(' 42,5 ')).toEqual({ kg: 42.5 }); expect(readWeight('1000')).toEqual({ kg: 1000 }); expect(readWeight('1.25')).toEqual({ kg: 1.25 });
  for (const bad of ['0', '-5', '1000.5', '12.345', 'heavy']) expect(readWeight(bad)).toHaveProperty('error');
 });
 it('reads pounds and stores kilograms when imperial units are selected', () => {
  expect(readWeight('150', 'imperial')).toEqual({ kg: 68.0389 });
  expect(readWeight('', 'imperial')).toEqual({ kg: null });
  expect(readWeight('0.02', 'imperial')).toHaveProperty('error');
  expect(readWeight('2204.63', 'imperial')).toHaveProperty('error');
  expect(formatWeight(68.0389, 'imperial')).toBe('150 lb');
  expect(formatWeight(42.5)).toBe('42.5 kg');
 });
 it('finds the heaviest set and which exercises beat their personal best', () => {
  const best = (name: string, bestKg: number): Best => ({ name, group: 'Chest', bestKg, bestReps: 12, achievedAt: day(1).toISOString(), lastKg: bestKg, sessions: 1 });
  const logged = [{ name: 'Press', group: 'Chest', sets: 3, reps: 12, weights: [40, 45, null] }, { name: 'Curl', group: 'Arms', sets: 1, reps: 10, weights: [12] }, { name: 'Row', group: 'Back', sets: 1, reps: 10, weights: [30] }, { name: 'Plank', group: 'Abs', sets: 1, reps: 1 }];
  expect(topWeight(logged[0]!)).toBe(45); expect(topWeight(logged[3]!)).toBeNull();
  // Press beats 42.5, Curl only equals its best, Row has no earlier best so its first weight is a record.
  expect(newRecords(logged, [best('Press', 42.5), best('Curl', 12)])).toEqual([{ name: 'Press', kg: 45 }, { name: 'Row', kg: 30 }]);
 });
 it('keeps only the lifts that set a new personal best, with the gain', () => {
  const lifts = dailyBest([{ date: '2026-12-01', kg: 40 }, { date: '2026-12-01', kg: 42.5 }, { date: '2026-12-08', kg: 42.5 }, { date: '2026-12-15', kg: 40 }, { date: '2026-12-22', kg: 47.5 }]);
  expect(lifts).toHaveLength(4);
  expect(recordHistory(lifts)).toEqual([{ date: '2026-12-01', kg: 42.5, gain: null }, { date: '2026-12-22', kg: 47.5, gain: 5 }]);
 });
 it('compares each week with the week before it', () => {
  const weeks = [{ weekStart: '2026-12-21', workouts: 3, sets: 30 }, { weekStart: '2026-12-14', workouts: 4, sets: 41 }, { weekStart: '2026-12-07', workouts: 4, sets: 38 }];
  expect(weekChanges(weeks).map(w => w.change)).toEqual([-1, 0, null]);
 });
});

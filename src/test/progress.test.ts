import { describe, expect, it } from 'vitest';
import { completedExercises, currentStreak, formatClock, restRemaining, weekSummary } from '@/lib/progress';
import type { Exercise } from '@/lib/exercises';
const exercise: Exercise = { id: 1, name: 'Test press', group: 'Chest', muscles: [], equipment: [], image: '', description: '', license: '', licenseUrl: '', author: '' };
const day = (d: number, h = 12) => new Date(2026, 11, d, h);
describe('FitTrack progress rules', () => {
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
});

import { describe, expect, it } from 'vitest';
import type { Exercise } from '@/lib/exercises';
import { upcomingWorkouts, weekdayIndex } from '@/lib/planner';
import { goalProgress, milestoneStatus } from '@/lib/goals';
import { formatMeasurement, metricChange, readMeasurement, type Measurement } from '@/lib/body';
import { buildSuggestion, pickCandidates, usableWith } from '@/lib/coach';

const exercise = (id: number, group = 'Chest', equipment: string[] = []): Exercise => ({ id, name: `Exercise ${id}`, group, muscles: [], equipment, image: '', description: '', license: '', licenseUrl: '', author: '' });
// 24 Dec 2026 is a Thursday.
const thursday = new Date(2026, 11, 24, 15);

describe('Weekly planner', () => {
  it('numbers the week from Monday (0) to Sunday (6)', () => { expect(weekdayIndex(thursday)).toBe(3); expect(weekdayIndex(new Date(2026, 11, 27))).toBe(6); expect(weekdayIndex(new Date(2026, 11, 28))).toBe(0); });
  it('lists the next 7 days that have a planned routine, starting today', () => {
    const routines = [{ id: 'a' }, { id: 'b' }];
    const plan = [{ weekday: 3, routineId: 'a' }, { weekday: 4, routineId: 'b' }, { weekday: 0, routineId: 'a' }, { weekday: 0, routineId: 'gone' }];
    const days = upcomingWorkouts(plan, routines, thursday);
    expect(days.map(d => d.label)).toEqual(['Today', 'Tomorrow', 'Monday']);
    expect(days.map(d => d.routines.map(r => r.id))).toEqual([['a'], ['b'], ['a']]);
    expect(days[2]?.date.getDate()).toBe(28);
  });
});

describe('Goals and milestones', () => {
  it('shows progress toward the weekly goal and marks it reached', () => {
    expect(goalProgress(1, 4)).toEqual({ percent: 25, remaining: 3, reached: false });
    expect(goalProgress(4, 4)).toEqual({ percent: 100, remaining: 0, reached: true });
    expect(goalProgress(6, 4)).toEqual({ percent: 100, remaining: 0, reached: true });
  });
  it('earns milestones at 1, 5, 10, 25, 50 and 100 workouts', () => {
    expect(milestoneStatus(0)).toEqual({ reached: [], next: 1, toGo: 1 });
    expect(milestoneStatus(7)).toEqual({ reached: [1, 5], next: 10, toGo: 3 });
    expect(milestoneStatus(120)).toEqual({ reached: [1, 5, 10, 25, 50, 100], next: null, toGo: 0 });
  });
});

describe('Body measurements', () => {
  const form = { date: '2026-12-24', weight: '', waist: '', chest: '', hips: '' };
  it('needs a date that is not in the future and at least one value', () => {
    expect(readMeasurement({ ...form, date: '' , weight: '70' }, thursday)).toEqual({ ok: false, error: 'Choose the date of the measurement.' });
    expect(readMeasurement({ ...form, date: '2026-12-25', weight: '70' }, thursday)).toEqual({ ok: false, error: 'The date cannot be in the future.' });
    expect(readMeasurement(form, thursday)).toEqual({ ok: false, error: 'Enter at least one measurement.' });
  });
  it('accepts sensible values with one decimal and rejects the rest', () => {
    expect(readMeasurement({ ...form, weight: '70,5', waist: '81' }, thursday)).toEqual({ ok: true, date: '2026-12-24', values: { weight: 70.5, waist: 81, chest: null, hips: null } });
    expect(readMeasurement({ ...form, weight: '5' }, thursday).ok).toBe(false);
    expect(readMeasurement({ ...form, weight: '70.55' }, thursday).ok).toBe(false);
    expect(readMeasurement({ ...form, hips: 'abc' }, thursday).ok).toBe(false);
  });
  it('accepts pounds and inches, then saves precise kg and cm values', () => {
    const result = readMeasurement({ ...form, weight: '154.3', waist: '31.5' }, thursday, 'imperial');
    expect(result).toEqual({ ok: true, date: '2026-12-24', values: { weight: 69.99, waist: 80.01, chest: null, hips: null } });
    expect(readMeasurement({ ...form, weight: '5' }, thursday, 'imperial').ok).toBe(false);
    expect(formatMeasurement(69.99, 'weight', 'imperial')).toBe('154.3 lb');
    expect(formatMeasurement(80.01, 'waist', 'imperial')).toBe('31.5 in');
  });
  it('reports the change from the first entry to the latest one', () => {
    const entry = (date: string, weight: number | null): Measurement => ({ id: date, date, weight, waist: null, chest: null, hips: null });
    expect(metricChange([entry('2026-12-20', 71.2), entry('2026-12-01', 73), entry('2026-12-10', null)], 'weight')).toBe(-1.8);
    expect(metricChange([entry('2026-12-20', 71.2)], 'weight')).toBeNull();
    expect(metricChange([entry('2026-12-20', 71.2), entry('2026-12-01', 73)], 'waist')).toBeNull();
  });
});

describe('AI routine suggestions', () => {
  const input = { goal: 'Build muscle', level: 'Beginner', focus: 'Upper body', minutes: 30, equipment: [3] } as const;
  it('only offers exercises that fit the equipment and focus', () => {
    expect(usableWith(exercise(1, 'Chest', ['Dumbbell', 'Bench']), ['Dumbbell'])).toBe(false);
    expect(usableWith(exercise(1, 'Chest', ['none (bodyweight exercise)']), [])).toBe(true);
    const pool = [exercise(1, 'Chest', ['Dumbbell']), exercise(1, 'Chest', ['Dumbbell']), exercise(2, 'Legs', ['Dumbbell']), exercise(3, 'Back', ['Barbell']), exercise(4, 'Arms')];
    expect(pickCandidates(pool, { ...input, equipment: [3] }).map(e => e.id)).toEqual([1, 4]);
  });
  it('drops exercises the AI made up, removes repeats and keeps sets and reps in range', () => {
    const candidates = [exercise(1), exercise(2)];
    const raw = { name: ' Push day ', summary: 'Short.', exercises: [{ id: 1, sets: 3, reps: 12, why: 'a' }, { id: 999, sets: 3, reps: 10, why: 'fake' }, { id: 1, sets: 4, reps: 8, why: 'again' }, { id: 2, sets: 40, reps: 0, why: 'b' }] };
    const suggestion = buildSuggestion(raw, candidates);
    expect(suggestion?.name).toBe('Push day');
    expect(suggestion?.exercises.map(e => [e.exercise.id, e.sets, e.reps])).toEqual([[1, 3, 12], [2, 10, 1]]);
    expect(buildSuggestion({ ...raw, exercises: [{ id: 999, sets: 3, reps: 10, why: 'fake' }] }, candidates)).toBeNull();
  });
});

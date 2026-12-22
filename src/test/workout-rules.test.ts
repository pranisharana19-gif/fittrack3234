import { describe, expect, it } from 'vitest';
import { addExercise, filterExercises, validateRoutine, type Exercise } from '@/lib/exercises';
const exercise: Exercise = { id: 1, name: 'Test press', group: 'Chest', muscles: ['Pectorals'], equipment: [], image: '', description: '', license: '', licenseUrl: '', author: '' };
describe('FitTrack workout rules', () => {
 it('requires a nonblank routine name', () => { expect(validateRoutine('  ', [{ exercise, sets: 3, reps: 12 }])).toBe('Routine name is required.'); });
 it('requires exercises before saving a routine', () => { expect(validateRoutine('Monday', [])).toBe('Add at least one exercise to your routine.'); });
 it('accepts a named routine with sets and reps', () => { expect(validateRoutine('Monday', [{ exercise, sets: 3, reps: 12 }])).toBeNull(); });
 it('rejects invalid sets and repetitions', () => { for (const [sets, reps] of [[0,12],[3,0],[1.5,12],[101,12],[3,1001]]) expect(validateRoutine('Monday', [{ exercise, sets: sets!, reps: reps! }])).toBe('Enter whole numbers: 1–100 sets and 1–1000 repetitions.'); });
 it('adds an exercise with editable default sets and reps', () => { expect(addExercise([], exercise)).toEqual([{ exercise, sets: 3, reps: 12 }]); });
 it('does not add an exercise twice', () => { expect(addExercise(addExercise([], exercise), exercise)).toHaveLength(1); });
 it('combines search and muscle group filters', () => { const rows = [exercise, { ...exercise, id: 2, name: 'Test curl', group: 'Arms', muscles: ['Biceps'] }]; expect(filterExercises(rows,'PRESS','Chest')).toEqual([exercise]); expect(filterExercises(rows, 'press', 'Arms')).toEqual([]); expect(filterExercises(rows,'Pectorals','All muscles')).toEqual([exercise]); });
});

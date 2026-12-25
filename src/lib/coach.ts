import { z } from 'zod';
import type { Exercise } from '@/lib/exercises';

// The choices on the AI coach form. Equipment ids and names are the ones the wger exercise service uses.
export const GOALS = ['General fitness', 'Build muscle', 'Get stronger', 'Lose fat'] as const;
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;
export const FOCUSES = ['Full body', 'Upper body', 'Lower body', 'Core'] as const;
export const MINUTES = [20, 30, 45, 60];
export const BODYWEIGHT = { id: 7, name: 'none (bodyweight exercise)' };
export const EQUIPMENT = [
  { id: 3, label: 'Dumbbells', name: 'Dumbbell' },
  { id: 1, label: 'Barbell', name: 'Barbell' },
  { id: 10, label: 'Kettlebell', name: 'Kettlebell' },
  { id: 6, label: 'Pull-up bar', name: 'Pull-up bar' },
  { id: 8, label: 'Bench', name: 'Bench' },
  { id: 11, label: 'Resistance band', name: 'Resistance band' },
  { id: 4, label: 'Gym mat', name: 'Gym mat' },
  { id: 12, label: 'Cable machine', name: 'Cable machine' },
];
export const FOCUS_GROUPS: Record<(typeof FOCUSES)[number], string[] | null> = {
  'Full body': null,
  'Upper body': ['Arms', 'Back', 'Chest', 'Shoulders'],
  'Lower body': ['Legs', 'Calves'],
  Core: ['Abs'],
};

export const coachInput = z.object({
  goal: z.enum(GOALS),
  level: z.enum(LEVELS),
  focus: z.enum(FOCUSES),
  minutes: z.number().refine(m => MINUTES.includes(m)),
  equipment: z.array(z.number()).max(EQUIPMENT.length).refine(ids => ids.every(id => EQUIPMENT.some(e => e.id === id))),
});
export type CoachInput = z.infer<typeof coachInput>;

export const aiRoutine = z.object({ name: z.string(), summary: z.string(), exercises: z.array(z.object({ id: z.number(), sets: z.number(), reps: z.number(), why: z.string() })) });
export type AiRoutine = z.infer<typeof aiRoutine>;
export type SuggestedExercise = { exercise: Exercise; sets: number; reps: number; why: string };
export type Suggestion = { name: string; summary: string; exercises: SuggestedExercise[] };
export type CoachResult = { ok: true; suggestion: Suggestion } | { ok: false; error: string };

// ---- Rules (plain functions, covered by src/test/features.test.ts) ----

/** True when every piece of equipment the exercise needs is available. Bodyweight is always available. */
export function usableWith(exercise: Exercise, equipmentNames: string[]) {
  return exercise.equipment.every(name => name === BODYWEIGHT.name || equipmentNames.includes(name));
}
/** Real exercises the AI may choose from: matching equipment and focus, no duplicates. */
export function pickCandidates(exercises: Exercise[], input: CoachInput, limit = 150) {
  const names = EQUIPMENT.filter(e => input.equipment.includes(e.id)).map(e => e.name);
  const groups = FOCUS_GROUPS[input.focus];
  const seen = new Set<number>();
  return exercises.filter(e => {
    if (seen.has(e.id) || !usableWith(e, names) || (groups && !groups.includes(e.group))) return false;
    seen.add(e.id); return true;
  }).slice(0, limit);
}
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(value)));
/** Keeps only exercises that really exist in the candidate list, once each, with sensible sets and reps. */
export function buildSuggestion(raw: AiRoutine, candidates: Exercise[]): Suggestion | null {
  const chosen: SuggestedExercise[] = [];
  for (const item of raw.exercises) {
    const exercise = candidates.find(c => c.id === item.id);
    if (!exercise || chosen.some(c => c.exercise.id === exercise.id)) continue;
    chosen.push({ exercise, sets: clamp(item.sets, 1, 10), reps: clamp(item.reps, 1, 60), why: item.why.trim() });
  }
  if (!chosen.length) return null;
  return { name: raw.name.trim().slice(0, 60) || 'AI suggested routine', summary: raw.summary.trim(), exercises: chosen.slice(0, 10) };
}

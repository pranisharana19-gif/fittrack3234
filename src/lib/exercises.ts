import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

const translationSchema = z.object({ language: z.number(), name: z.string(), description: z.string(), description_source: z.string().nullish() });
const exerciseSchema = z.object({ id: z.number(), category: z.object({ name: z.string() }), translations: z.array(translationSchema), muscles: z.array(z.object({ name: z.string(), name_en: z.string().nullish() })), equipment: z.array(z.object({ name: z.string() })), images: z.array(z.object({ image: z.string(), is_main: z.boolean() })), license: z.object({ short_name: z.string(), url: z.string() }), license_author: z.string() });
export type Exercise = { id: number; name: string; group: string; muscles: string[]; equipment: string[]; image: string; description: string; license: string; licenseUrl: string; author: string };
export type ExercisePage = { exercises: Exercise[]; next: string | null; count: number; error: string | null };
export const API_URL = 'https://wger.de/api/v2/exerciseinfo/?limit=100&language=2';
function normalize(raw: z.infer<typeof exerciseSchema>): Exercise | null {
  const english = raw.translations.find(t => t.language === 2);
  if (!english) return null;
  return { id: raw.id, name: english.name, group: raw.category.name, muscles: raw.muscles.map(m => m.name_en || m.name), equipment: raw.equipment.map(e => e.name), image: (raw.images.find(i => i.is_main) ?? raw.images[0])?.image ?? '', description: english.description_source || english.description.replace(/<[^>]*>/g, '\n').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim(), license: raw.license.short_name, licenseUrl: raw.license.url, author: raw.license_author };
}
export async function fetchExercises(url = API_URL): Promise<ExercisePage> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`Exercise service returned ${response.status}`);
    const data = z.object({ results: z.array(exerciseSchema), next: z.string().nullable(), count: z.number() }).parse(await response.json());
    return { exercises: data.results.map(normalize).filter((e): e is Exercise => e !== null), next: data.next, count: data.count, error: null };
  } catch { return { exercises: [], next: null, count: 0, error: 'The exercise library could not be loaded. Check your connection and try again.' }; }
}
export const exercisesQuery = queryOptions({ queryKey: ['exercises'], queryFn: () => fetchExercises(), staleTime: 300000 });
export const detailQuery = (id: string) => queryOptions({ queryKey: ['exercise', id], queryFn: async () => {
  try {
    const response = await fetch(`https://wger.de/api/v2/exerciseinfo/${encodeURIComponent(id)}/`, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('Not found');
    return { exercise: normalize(exerciseSchema.parse(await response.json())), error: null };
  } catch { return { exercise: null, error: 'This exercise could not be loaded. Check your connection or return to the library.' }; }
}, staleTime: 300000 });
export function filterExercises(exercises: Exercise[], search: string, muscle: string) {
  return exercises.filter(e => (muscle === 'All muscles' || e.group === muscle || e.muscles.includes(muscle)) && `${e.name} ${e.group} ${e.muscles.join(' ')}`.toLowerCase().includes(search.toLowerCase().trim()));
}
export type WorkoutExercise = { exercise: Exercise; sets: number; reps: number };
export function validateRoutine(name: string, exercises: WorkoutExercise[]) {
  if (!name.trim()) return 'Routine name is required.';
  if (!exercises.length) return 'Add at least one exercise to your routine.';
  if (exercises.some(e => !Number.isInteger(e.sets) || e.sets < 1 || e.sets > 100 || !Number.isInteger(e.reps) || e.reps < 1 || e.reps > 1000)) return 'Enter whole numbers: 1–100 sets and 1–1000 repetitions.';
  return null;
}
export function addExercise(items: WorkoutExercise[], exercise: Exercise) { return items.some(i => i.exercise.id === exercise.id) ? items : [...items, { exercise, sets: 3, reps: 12 }]; }

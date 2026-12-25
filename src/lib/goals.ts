import { supabase } from '@/integrations/supabase/client';

export const GOAL_CHOICES = [1, 2, 3, 4, 5, 6, 7];
export const MILESTONES = [1, 5, 10, 25, 50, 100];

// ---- Rules (plain functions, covered by src/test/features.test.ts) ----

/** How far this week's workouts are toward the weekly goal. The bar never goes past 100%. */
export function goalProgress(done: number, target: number) {
  return { percent: Math.min(100, Math.round((done / target) * 100)), remaining: Math.max(0, target - done), reached: done >= target };
}
/** Which milestones the total number of logged workouts has passed, and which comes next. */
export function milestoneStatus(total: number) {
  const next = MILESTONES.find(m => total < m) ?? null;
  return { reached: MILESTONES.filter(m => total >= m), next, toGo: next === null ? 0 : next - total };
}

// ---- Saved data ----

export async function fetchGoal(): Promise<number | null> {
  const { data, error } = await supabase.from('fitness_goals').select('weekly_workouts').maybeSingle();
  if (error) throw error;
  return data?.weekly_workouts ?? null;
}
export async function saveGoal(weeklyWorkouts: number) {
  if (!GOAL_CHOICES.includes(weeklyWorkouts)) throw new Error('Choose a goal from 1 to 7 workouts a week.');
  const { error } = await supabase.from('fitness_goals').upsert({ weekly_workouts: weeklyWorkouts, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) throw error;
}

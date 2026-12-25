import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearProgress, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { Award, Lock, PartyPopper, Target } from 'lucide-react';
import { useWorkout } from './WorkoutProvider';
import { fetchGoal, GOAL_CHOICES, goalProgress, MILESTONES, milestoneStatus, saveGoal } from '@/lib/goals';

/** The weekly goal with its progress bar, and the milestones earned from all logged workouts. */
export function GoalPanel({ workoutsThisWeek, totalWorkouts }: { workoutsThisWeek: number; totalWorkouts: number }) {
  const { ready, notice } = useWorkout();
  const queryClient = useQueryClient();
  const goal = useQuery({ queryKey: ['goal'], queryFn: fetchGoal, enabled: ready });
  const change = useMutation({
    mutationFn: saveGoal,
    onSuccess: (_, value) => { queryClient.setQueryData(['goal'], value); notice(`Weekly goal set to ${value} ${value === 1 ? 'workout' : 'workouts'}.`); },
    onError: () => notice('Your goal could not be saved. Please try again.'),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['goal'] }),
  });
  const target = change.isPending ? change.variables : goal.data ?? null;
  const progress = target ? goalProgress(workoutsThisWeek, target) : null;
  const milestones = milestoneStatus(totalWorkouts);
  return <div className="goal-grid">
    <section className={`panel goal-card ${progress?.reached ? 'reached' : ''}`} aria-label="Weekly goal">
      <div className="goal-head"><span className="stat-icon">{progress?.reached ? <PartyPopper size={21} /> : <Target size={21} />}</span><div><h2>Weekly goal</h2>
        <p>{goal.isError ? 'Your goal could not be loaded. Refresh to try again.' : !progress ? 'Choose how many workouts you want to finish each week.' : progress.reached ? `Goal reached! ${workoutsThisWeek} of ${target} workouts done this week.` : `${workoutsThisWeek} of ${target} workouts done · ${progress.remaining} to go this week.`}</p></div></div>
      {progress && <LinearProgress variant="determinate" value={progress.percent} color={progress.reached ? 'success' : 'primary'} aria-label="Progress toward your weekly goal" />}
      <div className="goal-choice"><span id="goal-choice-label">Workouts per week</span>
        <ToggleButtonGroup exclusive size="small" value={target} aria-labelledby="goal-choice-label" disabled={!ready || change.isPending} onChange={(_event, value: number | null) => { if (value) change.mutate(value); }}>
          {GOAL_CHOICES.map(n => <ToggleButton key={n} value={n} aria-label={`${n} ${n === 1 ? 'workout' : 'workouts'} per week`}>{n}</ToggleButton>)}
        </ToggleButtonGroup></div>
    </section>
    <section className="panel milestone-card" aria-label="Milestones">
      <div className="goal-head"><span className="stat-icon rose"><Award size={21} /></span><div><h2>Milestones</h2>
        <p>{milestones.next === null ? 'Every milestone earned. Incredible work!' : `${milestones.toGo} more ${milestones.toGo === 1 ? 'workout' : 'workouts'} to reach ${milestones.next}.`}</p></div></div>
      <ul className="milestone-list">{MILESTONES.map(m => { const earned = totalWorkouts >= m; return <li key={m} className={earned ? 'earned' : ''}>{earned ? <Award size={15} /> : <Lock size={13} />}<strong>{m}</strong><span>{m === 1 ? 'First workout' : 'workouts'}</span><span className="sr-only">{earned ? ' — earned' : ' — not earned yet'}</span></li>; })}</ul>
    </section>
  </div>;
}

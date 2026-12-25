import { useQuery } from '@tanstack/react-query';
import { Alert, Button, LinearProgress } from '@mui/material';
import { useWorkout } from './WorkoutProvider';
import { fetchGoal, goalProgress } from '@/lib/goals';
import { fetchWeeks, weekChanges } from '@/lib/progress';

function weekLabel(weekStart: string, index: number) {
  if (index === 0) return 'This week';
  if (index === 1) return 'Last week';
  const [y, m, d] = weekStart.split('-').map(Number);
  const start = new Date(y ?? 0, (m ?? 1) - 1, d ?? 1);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  const short = (date: Date) => date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  return `${short(start)} – ${short(end)}`;
}
function changeText(change: number | null, workouts: number) {
  if (change === null || (change === 0 && workouts === 0)) return '';
  if (change === 0) return 'Same as the week before';
  return `${Math.abs(change)} ${change > 0 ? 'more' : 'fewer'} than the week before`;
}

/** Workouts, sets and goal progress for each of the last weeks, newest first. */
export function WeeklySummary() {
  const { ready } = useWorkout();
  const weeks = useQuery({ queryKey: ['progress', 'weeks'], queryFn: fetchWeeks, enabled: ready });
  const goal = useQuery({ queryKey: ['goal'], queryFn: fetchGoal, enabled: ready });
  const target = goal.data ?? null;
  return <section className="summary-section" aria-label="Weekly summary"><div className="section-heading"><div><h2>Weekly summary</h2><p>{target ? `Each week from Monday to Sunday, measured against your current goal of ${target} ${target === 1 ? 'workout' : 'workouts'}.` : 'Each week from Monday to Sunday. Choose a weekly goal above to see goal progress.'}</p></div></div>
    {weeks.isError ? <Alert severity="error" action={<Button color="inherit" onClick={() => void weeks.refetch()}>Try again</Button>}>Your weekly summary could not be loaded.</Alert>
      : <ol className="panel week-list">{weekChanges(weeks.data ?? []).map((week, index) => { const progress = target ? goalProgress(week.workouts, target) : null; return <li key={week.weekStart} className={progress?.reached ? 'reached' : ''}>
        <div className="week-name"><strong>{weekLabel(week.weekStart, index)}</strong><span className={week.change && week.change > 0 ? 'up' : ''}>{changeText(week.change, week.workouts)}</span></div>
        <span className="week-number"><strong>{week.workouts}</strong> {week.workouts === 1 ? 'workout' : 'workouts'}</span>
        <span className="week-number"><strong>{week.sets}</strong> {week.sets === 1 ? 'set' : 'sets'}</span>
        <div className="week-goal">{progress && target ? <><span>{progress.reached ? `Goal reached · ${week.workouts} of ${target}` : `${week.workouts} of ${target} · ${progress.percent}% of goal`}</span><LinearProgress variant="determinate" value={progress.percent} color={progress.reached ? 'success' : 'primary'} aria-label={`Goal progress for ${weekLabel(week.weekStart, index).toLowerCase()}`} /></> : <span>No goal set</span>}</div>
      </li>; })}</ol>}
  </section>;
}

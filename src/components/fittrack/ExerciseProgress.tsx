import { useQuery } from '@tanstack/react-query';
import { Alert, Button, CircularProgress, MenuItem, TextField } from '@mui/material';
import { TrendingUp } from 'lucide-react';
import { useWorkout } from './WorkoutProvider';
import { formatDay, TrendChart } from './TrendChart';
import { dailyBest, fetchBests, fetchLifts, liftSummary } from '@/lib/progress';
import { formatWeight, toDisplayWeight, weightUnit } from '@/lib/units';

/** Uses the same private lift history as the personal-best cards, not the paginated workout list. */
export function ExerciseProgress({ selected, onSelect }: { selected: string; onSelect: (name: string) => void }) {
  const { ready, units } = useWorkout();
  const bests = useQuery({ queryKey: ['progress', 'bests'], queryFn: fetchBests, enabled: ready });
  const options = bests.data ?? [];
  const name = options.some(best => best.name === selected) ? selected : options[0]?.name ?? '';
  const lifts = useQuery({ queryKey: ['progress', 'lifts', name], queryFn: () => fetchLifts(name), enabled: ready && Boolean(name) });
  const days = dailyBest(lifts.data ?? []);
  const summary = liftSummary(lifts.data ?? []);
  return <section className="summary-section" aria-labelledby="exercise-progress-heading">
    <div className="section-heading"><div><h2 id="exercise-progress-heading">Exercise progress</h2><p>See how your logged lifting weight changes over time.</p></div><TrendingUp size={22} aria-hidden="true" /></div>
    {bests.isError ? <Alert severity="error" action={<Button color="inherit" onClick={() => void bests.refetch()}>Try again</Button>}>Your exercises could not be loaded.</Alert>
      : bests.isPending ? <CircularProgress aria-label="Loading exercises for progress" />
      : !options.length ? <div className="empty-state panel"><TrendingUp size={32} /><h3>Log a weight to start your chart</h3><p>Open a saved routine in My workout, enter a weight before completing a set, then finish the workout. Only exercises with logged weights appear here.</p></div>
      : <div className="panel exercise-progress-panel">
        <TextField select fullWidth label="Exercise to chart" value={name} onChange={event => onSelect(event.target.value)}>{options.map(best => <MenuItem key={best.name} value={best.name}>{best.name}</MenuItem>)}</TextField>
        <p className="exercise-progress-note">Heaviest completed set per day, from the last 100 workouts for this exercise. Blank weights are not counted.</p>
        {lifts.isError ? <Alert severity="error" action={<Button color="inherit" onClick={() => void lifts.refetch()}>Try again</Button>}>This exercise’s weights could not be loaded.</Alert>
          : lifts.isPending ? <CircularProgress aria-label="Loading exercise weights" />
          : summary ? <>
            <dl className="lift-summary"><div><dt>First logged day</dt><dd>{formatWeight(summary.firstKg, units)}</dd></div><div><dt>Latest logged day</dt><dd>{formatWeight(summary.latestKg, units)}</dd></div><div><dt>Change since first day</dt><dd>{summary.days < 2 ? 'Needs another day' : `${summary.changeKg > 0 ? '+' : summary.changeKg < 0 ? '−' : ''}${formatWeight(Math.abs(summary.changeKg), units)}`}</dd></div></dl>
            {days.length > 1 ? <TrendChart series={days.map(day => ({ date: day.date, value: Math.round(toDisplayWeight(day.kg, units) * 100) / 100 }))} label={`${name} weight`} unit={weightUnit(units)} /> : <p className="chart-empty">Log a weight for {name} on another day to see a trend. Your first weight is saved below.</p>}
            <details className="lift-values"><summary>View daily weights ({days.length})</summary><table><caption>{name} — heaviest set each day</caption><thead><tr><th scope="col">Date</th><th scope="col">Weight ({weightUnit(units)})</th></tr></thead><tbody>{[...days].reverse().map(day => <tr key={day.date}><td>{formatDay(day.date, true)}</td><td>{formatWeight(day.kg, units)}</td></tr>)}</tbody></table></details>
          </> : <p className="chart-empty">No weights are available for this exercise. Log a weighted set and finish your workout to start.</p>}
      </div>}
  </section>;
}
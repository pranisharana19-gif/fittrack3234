import { createFileRoute, createLink, Link } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, CircularProgress, IconButton, MenuItem, TextField } from '@mui/material';
import type { ChangeEvent } from 'react';
import { CalendarDays, Dumbbell, Play, X } from 'lucide-react';
import { pageHead } from '@/lib/metadata';
import { PageIntro } from '@/components/fittrack/Layout';
import { useWorkout } from '@/components/fittrack/WorkoutProvider';
import { fetchPlan, planRoutine, unplanRoutine, upcomingWorkouts, weekdayIndex, WEEKDAYS, type PlanEntry } from '@/lib/planner';

const ButtonLink = createLink(Button);
export const Route = createFileRoute('/planner')({
  head: () => pageHead('Weekly Planner — FitTrack', 'Schedule your saved routines for each day of the week and see which workouts are coming up.'),
  component: Planner,
});

function Planner() {
  const { routines, ready, notice } = useWorkout();
  const queryClient = useQueryClient();
  // The plan is private, so it loads in the browser once the personal space is connected.
  const plan = useQuery({ queryKey: ['plan'], queryFn: fetchPlan, enabled: ready });
  const change = useMutation({
    mutationFn: (c: { entry: PlanEntry; add: boolean }) => c.add ? planRoutine(c.entry) : unplanRoutine(c.entry),
    onSuccess: (_, c) => notice(c.add ? `Added to ${WEEKDAYS[c.entry.weekday]}.` : `Removed from ${WEEKDAYS[c.entry.weekday]}.`),
    onError: () => notice('Your plan could not be updated. Please try again.'),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['plan'] }),
  });
  const entries = plan.data ?? [];
  const today = new Date();
  const todayIndex = weekdayIndex(today);
  const upcoming = upcomingWorkouts(entries, routines, today);

  return <>
    <PageIntro eyebrow="PLAN YOUR WEEK" title="Weekly planner" description="Give each routine a day. The plan repeats every week."><Button component={Link} to="/my-workout" variant="outlined" startIcon={<Dumbbell size={17} />}>My routines</Button></PageIntro>
    {plan.isError ? <Alert severity="error" action={<Button color="inherit" onClick={() => void plan.refetch()}>Try again</Button>}>Your plan could not be loaded. Check your connection and try again.</Alert>
      : !ready || plan.isPending ? <div className="loading-state"><CircularProgress /><p>Loading your plan…</p></div>
      : !routines.length ? <div className="empty-state panel"><CalendarDays size={32} /><h2>Save a routine first</h2><p>Your planner schedules the routines you have saved. Build one, then come back to give it a day.</p><Button component={Link} to="/my-workout" variant="contained">Build a routine</Button></div>
      : <>
        <section className="panel upcoming-panel" aria-label="Coming up">
          <div className="section-heading"><div><h2>Coming up<span className="section-count">{upcoming.reduce((total, day) => total + day.routines.length, 0)}</span></h2><p>Your planned workouts for the next 7 days.</p></div><CalendarDays size={24} /></div>
          {upcoming.length ? <ol className="upcoming-list">{upcoming.map(day => <li key={day.date.toISOString()} className={day.label === 'Today' ? 'today' : ''}>
            <div className="upcoming-day"><strong>{day.label}</strong><span>{day.date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span></div>
            <ul>{day.routines.map(r => <li key={r.id}><div><strong>{r.name}</strong><span>{r.exercises.length} exercises · {r.exercises.reduce((total, e) => total + e.sets, 0)} sets</span></div>{day.label === 'Today' && <ButtonLink to="/session/$id" params={{ id: r.id }} variant="contained" size="small" startIcon={<Play size={14} />}>Start</ButtonLink>}</li>)}</ul>
          </li>)}</ol> : <p className="day-rest">Nothing planned yet. Add a routine to a day below.</p>}
        </section>
        <section><div className="section-heading"><div><h2>Your week</h2><p>Add or remove routines for each day.</p></div></div>
          <div className="week-grid">{WEEKDAYS.map((day, weekday) => {
            const planned = routines.filter(r => entries.some(p => p.weekday === weekday && p.routineId === r.id));
            const available = routines.filter(r => !planned.includes(r));
            return <div className={`panel day-card ${weekday === todayIndex ? 'today' : ''}`} key={day} role="group" aria-label={day}>
              <div className="day-head"><h3>{day}</h3>{weekday === todayIndex && <span className="section-count">Today</span>}</div>
              {planned.length ? <ul>{planned.map(r => <li key={r.id}><div><strong>{r.name}</strong><span>{r.exercises.length} exercises</span></div><IconButton size="small" aria-label={`Remove ${r.name} from ${day}`} disabled={change.isPending} onClick={() => change.mutate({ entry: { weekday, routineId: r.id }, add: false })}><X size={15} /></IconButton></li>)}</ul> : <p className="day-rest">Rest day</p>}
              {available.length > 0 && <TextField select fullWidth size="small" label="Add a routine" value="" disabled={change.isPending} onChange={(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { if (e.target.value) change.mutate({ entry: { weekday, routineId: e.target.value }, add: true }); }}>{available.map(r => <MenuItem key={r.id} value={r.id}>{r.name}</MenuItem>)}</TextField>}
            </div>;
          })}</div>
        </section>
      </>}
  </>;
}

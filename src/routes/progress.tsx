import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, CircularProgress, Dialog, DialogActions, DialogTitle, IconButton } from '@mui/material';
import { CalendarCheck, Dumbbell, Flame, Trash2, Trophy } from 'lucide-react';
import { pageHead } from '@/lib/metadata';
import { PageIntro } from '@/components/fittrack/Layout';
import { useWorkout } from '@/components/fittrack/WorkoutProvider';
import { GoalPanel } from '@/components/fittrack/GoalPanel';
import { WeeklySummary } from '@/components/fittrack/WeeklySummary';
import { PersonalBests } from '@/components/fittrack/PersonalBests';
import { ExerciseProgress } from '@/components/fittrack/ExerciseProgress';
import { SessionNotes } from '@/components/fittrack/SessionNotes';
import { z } from 'zod';
import { currentStreak, deleteSession, fetchActivity, fetchSessions, PAGE_SIZE, topWeight, weekSummary, type Session } from '@/lib/progress';
import { HISTORY_KEY, readLocalList, writeLocalList } from '@/lib/local-store';
import { formatWeight } from '@/lib/units';
export const Route = createFileRoute('/progress')({ validateSearch: z.object({ exercise: z.string().optional() }), head: () => pageHead('Your Progress — FitTrack', 'See exercise weight charts, workout history, weekly summaries, personal bests, and your current streak.'), component: Progress });
function Progress() {
  const { exercise } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { ready, notice, units } = useWorkout();
  const queryClient = useQueryClient();
  const [deleteId, setDeleteId] = useState('');
  // The log is private, so it loads in the browser once the personal space is connected.
  const activity = useQuery({ queryKey: ['progress', 'activity'], queryFn: fetchActivity, enabled: ready });
  const history = useInfiniteQuery({ queryKey: ['progress', 'history'], queryFn: ({ pageParam }) => fetchSessions(pageParam), initialPageParam: 0, getNextPageParam: last => last.sessions.length === PAGE_SIZE ? last.offset + last.sessions.length : undefined, enabled: ready });
  const sessions = history.data?.pages.flatMap(p => p.sessions) ?? [];
  const total = history.data?.pages[0]?.total ?? 0;
  // A copy of the loaded history lives in localStorage, so it is still readable after a reload without a connection.
  const [savedCopy, setSavedCopy] = useState<Session[]>([]);
  useEffect(() => { setSavedCopy(readLocalList<Session>(HISTORY_KEY)); }, []);
  useEffect(() => {
    if (!history.data) return;
    const loaded = history.data.pages.flatMap(p => p.sessions);
    writeLocalList(HISTORY_KEY, loaded); setSavedCopy(loaded);
  }, [history.data]);
  const today = new Date();
  const week = weekSummary(activity.data ?? [], today);
  const streak = currentStreak((activity.data ?? []).map(a => new Date(a.completedAt)), today);
  const remove = async () => {
    const id = deleteId; setDeleteId('');
    try { await deleteSession(id); await queryClient.invalidateQueries({ queryKey: ['progress'] }); notice('Workout removed from your log.'); }
    catch { notice('Could not remove the workout. Please try again.'); }
  };
  const failed = activity.isError || history.isError;
  const loading = !ready || activity.isPending || history.isPending;
  return <><PageIntro eyebrow="EVERY REP COUNTS" title="Your progress" description="Every finished workout lands here."><Button component={Link} to="/my-workout" variant="outlined" startIcon={<Dumbbell size={17} />}>Start a workout</Button></PageIntro>
    {failed ? <Alert severity="error" action={<Button color="inherit" onClick={() => { void activity.refetch(); void history.refetch(); }}>Try again</Button>}>Your workout log could not be loaded. Check your connection and try again.</Alert> : loading ? <div className="loading-state"><CircularProgress /><p>Loading your workout log…</p></div> : <>
      <div className="stats-grid"><div className="stat-card"><span className="stat-icon"><CalendarCheck size={21} /></span><div><strong>{week.workouts}<span>Workouts this week</span></strong><p>{week.sets} sets since Monday</p></div></div><div className="stat-card"><span className="stat-icon rose"><Flame size={21} /></span><div><strong>{streak}<span>Day streak</span></strong><p>Days in a row with a workout</p></div></div><div className="stat-card"><span className="stat-icon"><Trophy size={21} /></span><div><strong>{total}<span>Workouts logged</span></strong><p>Since you started</p></div></div></div>
      <GoalPanel workoutsThisWeek={week.workouts} totalWorkouts={total} />
      <ExerciseProgress selected={exercise ?? ''} onSelect={name => { void navigate({ search: prev => ({ ...prev, exercise: name }) }); }} />
      <WeeklySummary />
      <PersonalBests />
      <section><div className="section-heading"><div><h2>Workout history<span className="section-count">{total}</span></h2><p>Newest first.</p></div></div>
        {sessions.length ? <ol className="history-list">{sessions.map(s => <li className="panel history-card" key={s.id}><div className="history-head"><div><h3>{s.routineName}</h3><p>{new Date(s.completedAt).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · {new Date(s.completedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })} · {s.totalSets} sets</p></div><IconButton aria-label={`Remove ${s.routineName} from your log`} onClick={() => setDeleteId(s.id)}><Trash2 size={17} /></IconButton></div><ul>{s.exercises.map((e, index) => { const top = topWeight(e); return <li key={index}>{e.name}<span>{e.sets} × {e.reps}{top === null ? '' : ` · ${formatWeight(top, units)}`}</span></li>; })}</ul><SessionNotes session={s} /></li>)}</ol>
          : <div className="empty-state panel"><Trophy size={32} /><h3>No workouts logged yet</h3><p>Start a saved routine from My workout and finish it to see it here.</p><Button component={Link} to="/my-workout" variant="contained">Go to my workout</Button></div>}
        {history.hasNextPage && <div className="history-more"><Button variant="outlined" disabled={history.isFetchingNextPage} onClick={() => void history.fetchNextPage()}>{history.isFetchingNextPage ? 'Loading…' : 'Show older workouts'}</Button></div>}
      </section></>}
    {(failed || loading) && savedCopy.length > 0 && <section><div className="section-heading"><div><h2>Workout history<span className="section-count">{savedCopy.length}</span></h2><p>Copy saved on this device. Reconnect to edit notes or remove workouts.</p></div></div>
      <ol className="history-list">{savedCopy.map(s => <li className="panel history-card" key={s.id}><div className="history-head"><div><h3>{s.routineName}</h3><p>{new Date(s.completedAt).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · {s.totalSets} sets</p></div></div><ul>{s.exercises.map((e, index) => { const top = topWeight(e); return <li key={index}>{e.name}<span>{e.sets} × {e.reps}{top === null ? '' : ` · ${formatWeight(top, units)}`}</span></li>; })}</ul>{s.notes && <div className="history-notes"><h4>Workout note</h4><p>{s.notes}</p></div>}</li>)}</ol></section>}
    <Dialog open={Boolean(deleteId)} onClose={() => setDeleteId('')}><DialogTitle>Remove this workout from your log?</DialogTitle><DialogActions><Button onClick={() => setDeleteId('')}>Keep it</Button><Button color="error" onClick={() => void remove()}>Remove workout</Button></DialogActions></Dialog>
  </>;
}

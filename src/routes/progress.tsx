import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useMemo, useState } from 'react';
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
import { applyPending, changeOffline, dropChange, HISTORY_KEY, LOCAL_CHANGE_EVENT, readLocalList, readPending, writeLocalList, type PendingChange } from '@/lib/local-store';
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
  // localStorage holds a copy of the loaded history plus the changes still waiting to sync.
  const [savedCopy, setSavedCopy] = useState<Session[]>([]);
  const [pending, setPending] = useState<PendingChange[]>([]);
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const refresh = () => { setSavedCopy(readLocalList<Session>(HISTORY_KEY)); setPending(readPending()); };
    const network = () => setOnline(navigator.onLine);
    refresh(); network();
    window.addEventListener(LOCAL_CHANGE_EVENT, refresh); window.addEventListener('online', network); window.addEventListener('offline', network);
    return () => { window.removeEventListener(LOCAL_CHANGE_EVENT, refresh); window.removeEventListener('online', network); window.removeEventListener('offline', network); };
  }, []);
  // Waiting changes are laid over what Lovable Cloud returned, so an unsynced edit never appears to be undone.
  const sessions = useMemo(() => applyPending(history.data?.pages.flatMap(p => p.sessions) ?? [], pending), [history.data, pending]);
  useEffect(() => { if (history.data) { writeLocalList(HISTORY_KEY, sessions); setSavedCopy(sessions); } }, [history.data, sessions]);
  const total = Math.max(0, (history.data?.pages[0]?.total ?? 0) + pending.filter(c => c.type === 'create' && !history.data?.pages.some(p => p.sessions.some(s => s.id === c.id))).length - pending.filter(c => c.type === 'remove').length);
  const today = new Date();
  const week = weekSummary(activity.data ?? [], today);
  const streak = currentStreak((activity.data ?? []).map(a => new Date(a.completedAt)), today);
  // Without a connection, changes are saved on this device and uploaded by OfflineSync later.
  const offline = !ready || !online;
  const remove = async () => {
    const id = deleteId; setDeleteId('');
    if (offline || readPending().some(c => c.id === id && c.type === 'create')) {
      try { changeOffline({ id, type: 'remove' }); notice('Workout removed on this device. It will sync when you are back online.'); }
      catch { notice('Removal could not be saved on this device. Your workout is still here.'); }
      return;
    }
    try { await deleteSession(id); dropChange(id); await queryClient.invalidateQueries({ queryKey: ['progress'] }); notice('Workout removed from your log.'); }
    catch { notice('Could not remove the workout. Please try again.'); }
  };
  const failed = activity.isError || history.isError;
  const loading = !ready || activity.isPending || history.isPending;
  const historyList = (list: Session[]) => <ol className="history-list">{list.map(s => <li className="panel history-card" key={s.id}><div className="history-head"><div><h3>{s.routineName}</h3><p>{new Date(s.completedAt).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · {new Date(s.completedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })} · {s.totalSets} sets</p></div><IconButton aria-label={`Remove ${s.routineName} from your log`} onClick={() => setDeleteId(s.id)}><Trash2 size={17} /></IconButton></div><ul>{s.exercises.map((e, index) => { const top = topWeight(e); return <li key={index}>{e.name}<span>{e.sets} × {e.reps}{top === null ? '' : ` · ${formatWeight(top, units)}`}</span></li>; })}</ul><SessionNotes session={s} offline={offline} /></li>)}</ol>;
  return <><PageIntro eyebrow="EVERY REP COUNTS" title="Your progress" description="Every finished workout lands here."><Button component={Link} to="/my-workout" variant="outlined" startIcon={<Dumbbell size={17} />}>Start a workout</Button></PageIntro>
    {pending.length > 0 && <Alert severity="info" sx={{ mb: 2 }}>{pending.length === 1 ? '1 change is' : `${pending.length} changes are`} saved on this device and will sync when you are back online.</Alert>}
    {failed ? <Alert severity="error" action={<Button color="inherit" onClick={() => { void activity.refetch(); void history.refetch(); }}>Try again</Button>}>Your workout log could not be loaded. Check your connection and try again.</Alert> : loading ? (online ? <div className="loading-state"><CircularProgress /><p>Loading your workout log…</p></div> : <Alert severity="warning" sx={{ mb: 2 }}>You’re offline. Your totals, charts and personal bests return when you reconnect.</Alert>) : <>
      <div className="stats-grid"><div className="stat-card"><span className="stat-icon"><CalendarCheck size={21} /></span><div><strong>{week.workouts}<span>Workouts this week</span></strong><p>{week.sets} sets since Monday</p></div></div><div className="stat-card"><span className="stat-icon rose"><Flame size={21} /></span><div><strong>{streak}<span>Day streak</span></strong><p>Days in a row with a workout</p></div></div><div className="stat-card"><span className="stat-icon"><Trophy size={21} /></span><div><strong>{total}<span>Workouts logged</span></strong><p>Since you started</p></div></div></div>
      <GoalPanel workoutsThisWeek={week.workouts} totalWorkouts={total} />
      <ExerciseProgress selected={exercise ?? ''} onSelect={name => { void navigate({ search: prev => ({ ...prev, exercise: name }) }); }} />
      <WeeklySummary />
      <PersonalBests />
      <section><div className="section-heading"><div><h2>Workout history<span className="section-count">{total}</span></h2><p>Newest first.</p></div></div>
        {sessions.length ? historyList(sessions)
          : <div className="empty-state panel"><Trophy size={32} /><h3>No workouts logged yet</h3><p>Start a saved routine from My workout and finish it to see it here.</p><Button component={Link} to="/my-workout" variant="contained">Go to my workout</Button></div>}
        {history.hasNextPage && <div className="history-more"><Button variant="outlined" disabled={history.isFetchingNextPage} onClick={() => void history.fetchNextPage()}>{history.isFetchingNextPage ? 'Loading…' : 'Show older workouts'}</Button></div>}
      </section></>}
    {(failed || loading) && savedCopy.length > 0 && <section><div className="section-heading"><div><h2>Workout history<span className="section-count">{savedCopy.length}</span></h2><p>Copy saved on this device. Note edits and removals made here sync when you are back online.</p></div></div>
      {historyList(savedCopy)}</section>}
    <Dialog open={Boolean(deleteId)} onClose={() => setDeleteId('')}><DialogTitle>Remove this workout from your log?</DialogTitle><DialogActions><Button onClick={() => setDeleteId('')}>Keep it</Button><Button color="error" onClick={() => void remove()}>Remove workout</Button></DialogActions></Dialog>
  </>;
}

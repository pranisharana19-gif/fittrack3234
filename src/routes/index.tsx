import { createFileRoute, Link } from '@tanstack/react-router';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Alert, Button, Chip, CircularProgress, MenuItem, TextField, InputAdornment } from '@mui/material';
import { Search, SlidersHorizontal, ArrowRight, Dumbbell, Heart, Layers, Sparkles, ArrowUpRight, X } from 'lucide-react';
import { API_URL, exercisesQuery, fetchExercises, filterExercises } from '@/lib/exercises';
import { exerciseImage } from '@/lib/exercise-images';
import { pageHead } from '@/lib/metadata';
import { ExerciseCard } from '@/components/fittrack/ExerciseCard';
import { FirstUseGuide } from '@/components/fittrack/FirstUseGuide';
import { PageIntro } from '@/components/fittrack/Layout';
import { useWorkout } from '@/components/fittrack/WorkoutProvider';
import banner from '@/assets/fitness-banner.asset.json';
export const Route = createFileRoute('/')({
  validateSearch: (s: Record<string, unknown>): { q?: string; muscle?: string; sort?: string } => ({ ...(typeof s['q'] === 'string' && s['q'] ? { q: s['q'] } : {}), ...(typeof s['muscle'] === 'string' ? { muscle: s['muscle'] } : {}), ...(typeof s['sort'] === 'string' ? { sort: s['sort'] } : {}) }),
  loader: ({ context }) => context.queryClient.ensureQueryData(exercisesQuery),
  head: () => pageHead('FitTrack — Your Exercise Library', 'Find your next favourite exercise and create personal workouts with FitTrack.'),
  pendingComponent: () => <div className="loading-state"><CircularProgress /><p>Getting your exercise library ready…</p></div>,
  errorComponent: () => <Alert severity="error">The library could not be opened. Refresh to try again.</Alert>,
  notFoundComponent: () => <Alert severity="info">Library not found.</Alert>,
  component: Library,
});
function Library() {
  const { data } = useSuspenseQuery(exercisesQuery);
  const { q = '', muscle = 'All muscles', sort = 'recommended' } = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const { routines, favourites, draft } = useWorkout();
  const [request, setRequest] = useState<{ url: string; replace: boolean } | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [visibleCount, setVisibleCount] = useState(12);
  // An explicit async fetch inside useEffect supports retry and fetching the next public API page.
  useEffect(() => {
    if (!request) return;
    let active = true;
    async function loadMore() {
      setLoading(true); setLoadError('');
      const result = await fetchExercises(request!.url);
      if (!active) return;
      if (result.error) setLoadError(result.error);
      else queryClient.setQueryData(exercisesQuery.queryKey, request!.replace ? result : { ...result, exercises: [...data.exercises, ...result.exercises.filter(e => !data.exercises.some(old => old.id === e.id))] });
      setLoading(false); setRequest(null);
    }
    void loadMore(); return () => { active = false; };
  }, [request, queryClient]);
  const groups = ['All muscles', ...Array.from(new Set(data.exercises.map(e => e.group))).sort()];
  const filtered = filterExercises(data.exercises, q, muscle).sort((a, b) => sort === 'az' ? a.name.localeCompare(b.name) : Number(Boolean(exerciseImage(b))) - Number(Boolean(exerciseImage(a))) || a.id - b.id);
  const update = (values: { q?: string; muscle?: string; sort?: string }) => { setVisibleCount(12); void navigate({ to: '.', search: old => ({ ...old, ...values }), replace: true }); };
  return <>
    <PageIntro eyebrow="A GOOD DAY TO GET STRONGER" title="Let's get moving!" description="Find your next favourite exercise. Build a workout that’s yours."><Chip className="intro-chip" icon={<Sparkles size={15} />} label="Your journey, your pace" /></PageIntro>
    <section className="hero-banner" aria-label="Workout inspiration"><img src={banner.url} alt="Athlete holding a dumbbell in a softly lit gym" width={2160} height={720} fetchPriority="high" /><div className="hero-copy"><span className="hero-tag"><span />SHOW UP FOR YOURSELF</span><h2>Small steps.<br />Stronger you.</h2><p>Every rep is a little progress.<br />Let’s make today count.</p><Button component={Link} to="/my-workout" variant="contained" endIcon={<ArrowRight size={17} />}>Build my workout</Button></div><span className="hero-caption">CONSISTENCY OVER PERFECTION</span></section>
    <div className="stats-grid"><div className="stat-card"><span className="stat-icon"><Dumbbell size={21} /></span><div><strong>{data.exercises.length || '—'}<span>Exercises to explore</span></strong><p>Find your next challenge</p></div><ArrowUpRight size={18} /></div><Link to="/my-workout" className="stat-card"><span className="stat-icon"><Layers size={21} /></span><div><strong>{routines.length}<span>Saved workouts</span></strong><p>Built around your goals</p></div><ArrowUpRight size={18} /></Link><Link to="/favourites" className="stat-card"><span className="stat-icon rose"><Heart size={21} /></span><div><strong>{favourites.length}<span>Favourite exercises</span></strong><p>The moves you keep coming back to</p></div><ArrowUpRight size={18} /></Link></div>
    <FirstUseGuide />
    <section className="library-section"><div className="section-heading"><div><h2>Exercise library<span className="section-count">{filtered.length}</span></h2><p>A world of movement. Find what works for you.</p></div><span className="live-label"><span className="status-dot" />Powered by wger</span></div>
      <div className="search-controls"><TextField fullWidth placeholder="Search exercises, muscles, or movements…" value={q} onChange={e => update({ q: e.target.value })} slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search size={19} /></InputAdornment>, endAdornment: q ? <InputAdornment position="end"><Button aria-label="Clear search" onClick={() => update({ q: '' })} sx={{ minWidth: 28 }}><X size={16} /></Button></InputAdornment> : null }, htmlInput: { 'aria-label': 'Search exercises' } }} /><TextField select label="Sort by" value={sort} onChange={e => update({ sort: e.target.value })} className="sort-select"><MenuItem value="recommended">With images first</MenuItem><MenuItem value="az">Name: A–Z</MenuItem></TextField></div>
      <div className="muscle-filters"><span className="filter-label"><SlidersHorizontal size={16} />Muscle group</span><div>{groups.map(g => <Chip key={g} label={g === 'All muscles' ? 'All muscles' : g} clickable onClick={() => update({ muscle: g })} className={muscle === g ? 'filter-chip selected' : 'filter-chip'} />)}</div></div>
      <div className="results-label"><span>{q ? `Results for “${q}”` : muscle === 'All muscles' ? 'Discover your next move' : `${muscle} exercises`}<span> · {filtered.length} exercises loaded</span></span><span>{draft.length > 0 ? `${draft.length} in your workout` : 'Move with purpose'}</span></div>
      {(data.error || loadError) && <Alert severity="error" action={<Button color="inherit" onClick={() => setRequest({ url: API_URL, replace: true })}>Try again</Button>}>{data.error || loadError}</Alert>}
      {!data.error && filtered.length === 0 ? <div className="empty-state"><Search size={32} /><h3>No exercises found</h3><p>Try another search or choose a different muscle group.</p><Button onClick={() => update({ q: '', muscle: 'All muscles' })}>Clear filters</Button></div> : <div className="exercise-grid">{filtered.slice(0, visibleCount).map(e => <ExerciseCard key={e.id} exercise={e} />)}</div>}
      <div className="load-more">{visibleCount < filtered.length ? <Button variant="outlined" onClick={() => setVisibleCount(v => v + 12)}>Show more exercises<ArrowRight size={16} /></Button> : data.next && <Button variant="outlined" disabled={loading} onClick={() => setRequest({ url: data.next!, replace: false })}>{loading ? 'Loading exercises…' : 'Load more from wger'}</Button>}<small>Real exercise data. No guesswork. {q && 'Search covers currently loaded exercises.'}</small></div>
    </section>
  </>;
}

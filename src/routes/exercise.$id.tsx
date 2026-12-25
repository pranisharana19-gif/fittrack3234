import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Alert, Button, Chip, CircularProgress } from '@mui/material';
import { ArrowLeft, Heart, Plus, Dumbbell } from 'lucide-react';
import { detailQuery } from '@/lib/exercises';
import { pageHead } from '@/lib/metadata';
import { useWorkout } from '@/components/fittrack/WorkoutProvider';
import { ExerciseImage } from '@/components/fittrack/ExerciseImage';
import { exerciseImage } from '@/lib/exercise-images';
export const Route = createFileRoute('/exercise/$id')({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(detailQuery(params.id)),
  head: ({ loaderData }) => pageHead(`${loaderData?.exercise?.name ?? 'Exercise details'} — FitTrack`, `Explore ${loaderData?.exercise?.name ?? 'an exercise'}, its target muscles, and instructions. Save it to your FitTrack workout.`),
  pendingComponent: () => <div className="loading-state"><CircularProgress /><p>Loading your exercise…</p></div>,
  errorComponent: () => <Alert severity="error">Exercise details are unavailable. Return to the library and try again.</Alert>,
  notFoundComponent: () => <Alert severity="info">Exercise not found.</Alert>,
  component: ExerciseDetails,
});
function ExerciseDetails() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(detailQuery(id));
  const { favourites, toggleFavourite, add, draft } = useWorkout();
  const e = data.exercise;
  if (!e) return <><Button component={Link} to="/" startIcon={<ArrowLeft size={18} />}>Back to library</Button><Alert severity="error">{data.error || 'This exercise has no English description.'}</Alert></>;
  const liked = favourites.some(f => f.id === e.id);
  const added = draft.some(f => f.exercise.id === e.id);
  const image = exerciseImage(e);
  return <><Button component={Link} to="/" startIcon={<ArrowLeft size={18} />} className="back-link">Back to library</Button><div className="detail-grid"><div className="detail-image api-image"><ExerciseImage exercise={e} priority /></div><div className="detail-info"><Chip label={e.group} /><h1>{e.name}</h1><p className="equipment"><Dumbbell size={17} />{e.equipment.join(' · ') || 'Bodyweight'}</p><h3>Target muscles</h3><div className="detail-muscles">{e.muscles.length ? e.muscles.map(m => <Chip key={m} label={m} variant="outlined" />) : <p>Muscle information isn’t available for this exercise.</p>}</div><div className="detail-actions"><Button variant="contained" disabled={added} onClick={() => add(e)} startIcon={<Plus size={17} />}>{added ? 'Added to workout' : 'Add to workout'}</Button><Button variant="outlined" onClick={() => void toggleFavourite(e)} startIcon={<Heart size={17} fill={liked ? 'currentColor' : 'none'} />}>{liked ? 'Favourited' : 'Favourite'}</Button></div><Button component={Link} to="/my-workout">Go to my workout →</Button></div></div><section className="instructions panel"><span className="eyebrow">MAKE EVERY REP COUNT</span><h2>How to do it</h2><p>{e.description || 'Instructions haven’t been provided by wger for this exercise.'}</p><div className="safety-note">Train at your own pace. Start light, focus on form, and stop if you feel pain.</div><small>{image && image.source !== 'wger' && <>Photo: <a href={image.sourceUrl} target="_blank" rel="noreferrer">Free Exercise DB</a> · Unlicense. </>}Exercise information{image?.source === 'wger' ? ' and image' : ''}: wger · <a href={e.licenseUrl} target="_blank" rel="noreferrer">{e.license}</a>{e.author ? ` · ${e.author}` : ''}</small></section></>;
}

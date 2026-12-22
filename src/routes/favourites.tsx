import { createFileRoute, Link } from '@tanstack/react-router';
import { Button, CircularProgress } from '@mui/material';
import { Heart, ArrowRight } from 'lucide-react';
import { pageHead } from '@/lib/metadata';
import { PageIntro } from '@/components/fittrack/Layout';
import { useWorkout } from '@/components/fittrack/WorkoutProvider';
import { ExerciseCard } from '@/components/fittrack/ExerciseCard';
export const Route = createFileRoute('/favourites')({ head: () => pageHead('Your Favourite Exercises — FitTrack', 'Keep your favourite movements together and add them to your next workout.'), component: Favourites });
function Favourites() { const { favourites, ready } = useWorkout(); return <><PageIntro eyebrow="THE MOVES YOU LOVE" title="Your favourites" description="A little collection of your go-to movements." />{favourites.length ? <div className="exercise-grid">{favourites.map(e => <ExerciseCard key={e.id} exercise={e} />)}</div> : <div className="empty-state panel"><Heart size={38} /><h2>No favourites yet</h2><p>Tap the heart on an exercise to keep it here for your next session.</p>{!ready && <p><CircularProgress size={16} /> Connecting personal saves…</p>}<Button component={Link} to="/" variant="contained" endIcon={<ArrowRight size={17} />}>Explore exercises</Button></div>}</>; }

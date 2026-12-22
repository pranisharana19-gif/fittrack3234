import { Link } from '@tanstack/react-router';
import { Card, IconButton, Button, Chip } from '@mui/material';
import { Heart, Plus, ArrowUpRight, Dumbbell } from 'lucide-react';
import type { Exercise } from '@/lib/exercises';
import { useWorkout } from './WorkoutProvider';
import banner from '@/assets/fitness-banner.asset.json';
export function ExerciseCard({ exercise }: { exercise: Exercise }) {
  const { favourites, toggleFavourite, add, draft } = useWorkout();
  const liked = favourites.some(e => e.id === exercise.id);
  const added = draft.some(e => e.exercise.id === exercise.id);
  return <Card className="exercise-card" elevation={0}>
    <div className={`exercise-image ${exercise.image ? 'api-image' : 'illustration'}`}>
      <Link to="/exercise/$id" params={{ id: String(exercise.id) }} aria-label={`View ${exercise.name}`}><img src={exercise.image || banner.url} alt={exercise.image ? exercise.name : 'Illustrative fitness training photo'} loading="lazy" /></Link>
      <Chip className="muscle-badge" label={exercise.group} size="small" />
      <IconButton className={`favourite-button ${liked ? 'liked' : ''}`} aria-label={`${liked ? 'Unfavourite' : 'Favourite'} ${exercise.name}`} onClick={() => void toggleFavourite(exercise)}><Heart size={18} fill={liked ? 'currentColor' : 'none'} /></IconButton>
      {!exercise.image && <span className="image-credit">Training inspiration</span>}
    </div>
    <div className="exercise-card-content"><Link className="exercise-title" to="/exercise/$id" params={{ id: String(exercise.id) }}>{exercise.name}<ArrowUpRight size={17} /></Link>
      <p className="equipment"><Dumbbell size={14} />{exercise.equipment.join(' · ') || 'Bodyweight'}</p>
      <Button variant="outlined" fullWidth startIcon={<Plus size={16} />} onClick={() => add(exercise)} disabled={added}>{added ? 'Added to workout' : 'Add to workout'}</Button>
    </div>
  </Card>;
}

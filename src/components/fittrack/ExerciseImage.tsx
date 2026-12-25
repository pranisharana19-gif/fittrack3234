import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import type { Exercise } from '@/lib/exercises';
import { exerciseImage } from '@/lib/exercise-images';

export function ExerciseImage({ exercise, priority = false }: { exercise: Exercise; priority?: boolean }) {
  const image = exerciseImage(exercise);
  const [failedUrl, setFailedUrl] = useState('');
  if (!image || failedUrl === image.url) return <div className="exercise-image-unavailable"><ImageOff size={28} aria-hidden="true" /><span>{image ? 'Exercise image unavailable' : 'No verified exercise image'}</span></div>;
  return <><img src={image.url} alt={exercise.name} width={640} height={480} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} onError={() => setFailedUrl(image.url)} /><span className="exercise-photo-credit">{image.source}</span></>;
}
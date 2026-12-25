import { describe, expect, it } from 'vitest';
import { exerciseImage } from '@/lib/exercise-images';

describe('Genuine exercise images', () => {
  it('uses the exercise-specific wger image when available', () => {
    expect(exerciseImage({ id: 189, name: 'Deficit Deadlift', image: 'https://wger.de/media/example.jpg' })?.url).toBe('https://wger.de/media/example.jpg');
  });
  it('supplies a reviewed exact match when wger has no photo', () => {
    expect(exerciseImage({ id: 189, name: 'Deficit Deadlift', image: '' })?.url).toContain('/exercise-189.jpg');
  });
  it('does not reuse a photo for an unmatched exercise', () => {
    expect(exerciseImage({ id: 189, name: 'Different deadlift', image: '' })).toBeNull();
    expect(exerciseImage({ id: 9, name: '2 Handed Kettlebell Swing', image: '' })).toBeNull();
  });
});
it.each([[235, 'Flutter Kicks'], [655, 'Tricep Dumbbell Kickback'], [1376, 'Recumbent Bike'], [1465, 'Spider Curl'], [1809, 'Reverse Hyperextension']] as const)('does not show an ambiguous or different variation for %s', (id, name) => { expect(exerciseImage({ id, name, image: '' })).toBeNull(); });

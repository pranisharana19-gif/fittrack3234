import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkoutProvider, useWorkout } from '@/components/fittrack/WorkoutProvider';
import { FAVOURITES_KEY, HISTORY_KEY, readLocalList, writeLocalList } from '@/lib/local-store';
import type { Exercise } from '@/lib/exercises';

const cloud = vi.hoisted(() => ({ offline: false, favourites: [] as { exercise: unknown }[] }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  auth: { getSession: async () => { if (cloud.offline) throw new Error('offline'); return { data: { session: { user: { id: 'visitor' } } } }; } },
  from: (table: string) => ({
    select: () => ({
      order: async () => ({ data: [], error: null }),
      maybeSingle: async () => ({ data: null, error: null }),
      then: (resolve: (value: unknown) => void) => resolve({ data: table === 'favourite_exercises' ? cloud.favourites : [], error: null }),
    }),
    insert: async () => ({ error: null }),
    delete: () => ({ eq: () => ({ eq: async () => ({ error: null }) }) }),
  }),
} }));

const squat = { id: 7, name: 'Squat' } as unknown as Exercise;
const lunge = { id: 9, name: 'Lunge' } as unknown as Exercise;
function Favourites() {
  const { favourites, ready, toggleFavourite } = useWorkout();
  return <><ul aria-label="Favourites">{favourites.map(e => <li key={e.id}>{e.name}</li>)}</ul>
    <button disabled={!ready} onClick={() => void toggleFavourite(lunge)}>Toggle lunge</button></>;
}
afterEach(cleanup);
beforeEach(() => { window.localStorage.clear(); cloud.offline = false; cloud.favourites = []; });

describe('localStorage copies', () => {
  it('reads back what was saved and treats damaged text as empty', () => {
    writeLocalList(HISTORY_KEY, [{ id: 'a' }]);
    expect(readLocalList(HISTORY_KEY)).toEqual([{ id: 'a' }]);
    window.localStorage.setItem(HISTORY_KEY, '{not a list');
    expect(readLocalList(HISTORY_KEY)).toEqual([]);
  });
  it('shows favourites from localStorage when the network is unavailable', async () => {
    writeLocalList(FAVOURITES_KEY, [squat]); cloud.offline = true;
    render(<WorkoutProvider><Favourites /></WorkoutProvider>);
    expect(await screen.findByText('Squat')).toBeInTheDocument();
  });
  it('keeps existing online favourites and saves every change to localStorage', async () => {
    cloud.favourites = [{ exercise: squat }];
    render(<WorkoutProvider><Favourites /></WorkoutProvider>);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Toggle lunge' })).toBeEnabled());
    expect(readLocalList<Exercise>(FAVOURITES_KEY).map(e => e.name)).toEqual(['Squat']);
    fireEvent.click(screen.getByRole('button', { name: 'Toggle lunge' }));
    await waitFor(() => expect(readLocalList<Exercise>(FAVOURITES_KEY).map(e => e.name)).toEqual(['Squat', 'Lunge']));
    fireEvent.click(screen.getByRole('button', { name: 'Toggle lunge' }));
    await waitFor(() => expect(readLocalList<Exercise>(FAVOURITES_KEY).map(e => e.name)).toEqual(['Squat']));
  });
});

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionNotes } from '@/components/fittrack/SessionNotes';
import { logSession, MAX_NOTE_LENGTH, saveSessionNotes, validateWorkoutNote, type Session } from '@/lib/progress';
const store = vi.hoisted(() => ({ notes: '', fail: false, notice: vi.fn(), insert: vi.fn() }));
vi.mock('@/components/fittrack/WorkoutProvider', () => ({ useWorkout: () => ({ notice: store.notice }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => ({
  insert: async (values: unknown) => { store.insert(values); return { error: null }; },
  update: (values: { notes: string }) => ({ eq: () => ({ select: () => ({ single: async () => {
    if (store.fail) return { error: new Error('Offline') };
    store.notes = values.notes; return { data: { id: 'session' }, error: null };
  } }) }) }),
}) } }));
const session: Session = { id: 'session', routineName: 'Morning workout', completedAt: '2026-12-25T12:00:00Z', exercises: [], totalSets: 1, notes: '' };
const mount = (notes = '', offline = false) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}><SessionNotes session={{ ...session, notes }} offline={offline} /></QueryClientProvider>);
afterEach(cleanup);
beforeEach(() => { store.notes = ''; store.fail = false; store.notice.mockClear(); store.insert.mockClear(); });
describe('Workout session notes', () => {
  it('accepts optional notes up to 1000 characters and rejects longer notes', () => {
    expect(validateWorkoutNote('')).toBeNull();
    expect(validateWorkoutNote('a'.repeat(MAX_NOTE_LENGTH))).toBeNull();
    expect(validateWorkoutNote('a'.repeat(MAX_NOTE_LENGTH + 1))).toBe('Keep your note to 1000 characters or fewer.');
  });
  it('saves a trimmed note with the completed session without changing its sets or weights', async () => {
    const exercises = [{ name: 'Press', group: 'Chest', sets: 2, reps: 10, weights: [20, 25] }];
    await logSession('routine', 'Morning workout', exercises, '  Felt strong. Improve control next time.  ');
    expect(store.insert).toHaveBeenCalledWith(expect.objectContaining({ notes: 'Felt strong. Improve control next time.', exercises, total_sets: 2 }));
  });
  it('can edit a saved note, reopen it, and remove it by saving a blank note', async () => {
    const view = mount('Felt tired.'); fireEvent.click(screen.getByRole('button', { name: 'Edit note' }));
    fireEvent.change(screen.getByLabelText('Edit session note'), { target: { value: '  Felt stronger. Next time: slower reps.  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }));
    await waitFor(() => expect(store.notes).toBe('Felt stronger. Next time: slower reps.'));
    view.unmount(); mount(store.notes);
    expect(screen.getByText('Felt stronger. Next time: slower reps.')).toBeInTheDocument();
    await saveSessionNotes('session', '   '); expect(store.notes).toBe('');
  });
  it('retains unsaved text and does not claim success after a failed save', async () => {
    store.fail = true; mount(); fireEvent.click(screen.getByRole('button', { name: 'Add note' }));
    fireEvent.change(screen.getByLabelText('Edit session note'), { target: { value: 'Felt tired. Rest more.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }));
    await screen.findByRole('alert');
    expect(screen.getByLabelText('Edit session note')).toHaveValue('Felt tired. Rest more.');
    expect(store.notice).not.toHaveBeenCalled();
  });
  it('keeps an offline note edit on this device without contacting the server', async () => {
    window.localStorage.clear(); mount('Felt tired.', true);
    fireEvent.click(screen.getByRole('button', { name: 'Edit note' }));
    fireEvent.change(screen.getByLabelText('Edit session note'), { target: { value: '  Go heavier next time.  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }));
    await waitFor(() => expect(store.notice).toHaveBeenCalledWith('Note saved on this device. It will sync when you are back online.'));
    expect(JSON.parse(window.localStorage.getItem('fittrack.pending') ?? '[]')).toEqual([{ id: 'session', type: 'note', notes: 'Go heavier next time.' }]);
    expect(store.notes).toBe('');
  });
});

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkoutProvider, useWorkout } from '@/components/fittrack/WorkoutProvider';

const store = vi.hoisted(() => ({ preference: null as null | { theme_mode: string; unit_system: string }, fail: false }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  auth: { getSession: async () => ({ data: { session: { user: { id: 'visitor' } } } }) },
  from: (table: string) => ({
    select: () => ({
      order: async () => ({ data: [], error: null }),
      maybeSingle: async () => ({ data: store.preference, error: null }),
      then: (resolve: (value: unknown) => void) => resolve({ data: [], error: null }),
    }),
    upsert: async (values: { theme_mode: string; unit_system: string }) => {
      if (store.fail) return { error: new Error('Save failed') };
      if (table === 'user_preferences') store.preference = { theme_mode: values.theme_mode, unit_system: values.unit_system };
      return { error: null };
    },
  }),
} }));

function Controls() {
  const { ready, themeMode, themeBusy, changeTheme, units, changeUnits } = useWorkout();
  return <><output aria-label="Current theme">{themeMode}</output><output aria-label="Current units">{units}</output>
    <button disabled={!ready || themeBusy} onClick={() => void changeTheme(themeMode === 'dark' ? 'light' : 'dark')}>Change theme</button>
    <button disabled={!ready || themeBusy} onClick={() => void changeUnits('imperial')}>Choose pounds</button></>;
}
const mount = () => render(<WorkoutProvider><Controls /></WorkoutProvider>);
const ready = async () => { await waitFor(() => expect(screen.getByRole('button', { name: 'Change theme' })).toBeEnabled()); };
afterEach(cleanup);
beforeEach(() => { store.preference = null; store.fail = false; });

describe('Saved theme preference', () => {
  it('remembers light and dark after reopening and keeps the unit choice', async () => {
    let view = mount(); await ready();
    fireEvent.click(screen.getByRole('button', { name: 'Choose pounds' }));
    await waitFor(() => expect(screen.getByLabelText('Current units')).toHaveTextContent('imperial'));
    fireEvent.click(screen.getByRole('button', { name: 'Change theme' }));
    await waitFor(() => expect(screen.getByLabelText('Current theme')).toHaveTextContent('light'));
    view.unmount(); view = mount(); await ready();
    expect(screen.getByLabelText('Current theme')).toHaveTextContent('light');
    expect(screen.getByLabelText('Current units')).toHaveTextContent('imperial');
    fireEvent.click(screen.getByRole('button', { name: 'Change theme' }));
    await waitFor(() => expect(store.preference?.theme_mode).toBe('dark'));
    view.unmount(); mount(); await ready();
    expect(screen.getByLabelText('Current theme')).toHaveTextContent('dark');
  });
  it('changing units does not reset a saved light theme', async () => {
    store.preference = { theme_mode: 'light', unit_system: 'metric' };
    mount(); await ready(); fireEvent.click(screen.getByRole('button', { name: 'Choose pounds' }));
    await waitFor(() => expect(store.preference).toEqual({ theme_mode: 'light', unit_system: 'imperial' }));
  });
  it('does not claim a theme is saved if saving fails', async () => {
    mount(); await ready(); store.fail = true;
    fireEvent.click(screen.getByRole('button', { name: 'Change theme' }));
    await screen.findByText('Your theme choice could not be saved. Please try again.');
    expect(screen.getByLabelText('Current theme')).toHaveTextContent('dark');
    expect(store.preference).toBeNull();
  });
});

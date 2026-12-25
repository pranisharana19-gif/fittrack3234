import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { syncPendingChanges } from '@/lib/progress';
import { readPending } from '@/lib/local-store';
import { useWorkout } from './WorkoutProvider';

/** Sends completed workouts, edits and removals once the personal space is connected again. */
export function OfflineSync() {
  const { ready, notice } = useWorkout();
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!ready) return;
    const sync = async () => {
      if (!navigator.onLine || !readPending().length) return;
      // A read started during reconnection must not restore history from before the queued writes.
      await queryClient.cancelQueries({ queryKey: ['progress'] });
      const { synced } = await syncPendingChanges();
      await queryClient.invalidateQueries({ queryKey: ['progress'] });
      if (!synced) return;
      notice(synced === 1 ? 'Your offline change is now synced.' : `Your ${synced} offline changes are now synced.`);
    };
    void sync();
    const online = () => { void sync(); };
    window.addEventListener('online', online);
    window.addEventListener('focus', online);
    const retry = window.setInterval(online, 30000);
    return () => { window.removeEventListener('online', online); window.removeEventListener('focus', online); window.clearInterval(retry); };
  }, [ready, notice, queryClient]);
  return null;
}

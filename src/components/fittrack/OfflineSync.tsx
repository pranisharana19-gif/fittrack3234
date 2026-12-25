import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { syncPendingChanges } from '@/lib/progress';
import { useWorkout } from './WorkoutProvider';

/** Sends note edits and removals made offline to Lovable Cloud once the personal space is connected again. */
export function OfflineSync() {
  const { ready, notice } = useWorkout();
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!ready) return;
    const sync = async () => {
      const { synced } = await syncPendingChanges();
      if (!synced) return;
      await queryClient.invalidateQueries({ queryKey: ['progress'] });
      notice(synced === 1 ? 'Your offline change is now synced.' : `Your ${synced} offline changes are now synced.`);
    };
    void sync();
    const online = () => { void sync(); };
    window.addEventListener('online', online);
    return () => window.removeEventListener('online', online);
  }, [ready, notice, queryClient]);
  return null;
}

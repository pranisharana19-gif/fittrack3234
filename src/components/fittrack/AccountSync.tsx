import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useWorkout } from './WorkoutProvider';

/** The app's one listener for logging in and out. It reloads personal data when a different person arrives. */
export function AccountSync() {
  const { identityChanged } = useWorkout();
  const queryClient = useQueryClient();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      // Token refreshes and the first session on page load are not a change of person.
      if (event !== 'SIGNED_IN' && event !== 'SIGNED_OUT' && event !== 'USER_UPDATED' && event !== 'PASSWORD_RECOVERY') return;
      const different = identityChanged(session?.user ?? null);
      // After logging out there is nobody to load data for until the guest space reconnects.
      if (different && event !== 'SIGNED_OUT') void queryClient.resetQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [identityChanged, queryClient]);
  return null;
}

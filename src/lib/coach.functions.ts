import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { coachInput } from './coach';
import { suggestRoutine } from './coach.server';

// Only a visitor with a personal session may spend AI usage; the choices are validated before the call.
export const suggestWorkout = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => coachInput.parse(data))
  .handler(async ({ data }) => suggestRoutine(data));

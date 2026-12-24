import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { briefCheckInput } from './brief-check';
import { runBriefCheck } from './brief-check.server';

// Only a visitor with a personal session may spend AI usage; the texts are validated before the call.
export const checkBrief = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => briefCheckInput.parse(data))
  .handler(async ({ data }) => runBriefCheck(data));

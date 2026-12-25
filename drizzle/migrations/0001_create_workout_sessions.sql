CREATE TABLE public.workout_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  routine_id uuid,
  routine_name text NOT NULL CHECK (length(btrim(routine_name)) > 0),
  exercises jsonb NOT NULL,
  total_sets integer NOT NULL CHECK (total_sets > 0),
  completed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX workout_sessions_user_completed_idx ON public.workout_sessions (user_id, completed_at DESC, id);
GRANT SELECT, INSERT, DELETE ON public.workout_sessions TO authenticated;
GRANT ALL ON public.workout_sessions TO service_role;
ALTER TABLE public.workout_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their workout log" ON public.workout_sessions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Owners add to their workout log" ON public.workout_sessions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owners delete from their workout log" ON public.workout_sessions FOR DELETE TO authenticated USING (auth.uid() = user_id);
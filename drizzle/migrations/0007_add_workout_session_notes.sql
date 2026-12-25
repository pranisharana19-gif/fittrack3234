ALTER TABLE public.workout_sessions ADD COLUMN notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 1000);
GRANT UPDATE (notes) ON public.workout_sessions TO authenticated;
CREATE POLICY "Owners update their workout notes" ON public.workout_sessions FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY "Owners read their workout log" ON public.workout_sessions;
DROP POLICY "Owners add to their workout log" ON public.workout_sessions;
DROP POLICY "Owners delete from their workout log" ON public.workout_sessions;
CREATE POLICY "Owners read their workout log" ON public.workout_sessions FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Owners add to their workout log" ON public.workout_sessions FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners delete from their workout log" ON public.workout_sessions FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);
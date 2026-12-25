CREATE TABLE public.planned_workouts (
  user_id uuid NOT NULL DEFAULT auth.uid(),
  weekday smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  routine_id uuid NOT NULL REFERENCES public.workout_routines(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, weekday, routine_id)
);
CREATE INDEX planned_workouts_routine_idx ON public.planned_workouts (routine_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.planned_workouts TO authenticated;
GRANT ALL ON public.planned_workouts TO service_role;
ALTER TABLE public.planned_workouts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own weekly plan" ON public.planned_workouts FOR ALL TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()) AND routine_id IN (SELECT id FROM public.workout_routines WHERE user_id = (select auth.uid())));

CREATE TABLE public.fitness_goals (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  weekly_workouts smallint NOT NULL CHECK (weekly_workouts BETWEEN 1 AND 7),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fitness_goals TO authenticated;
GRANT ALL ON public.fitness_goals TO service_role;
ALTER TABLE public.fitness_goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own weekly goal" ON public.fitness_goals FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE TABLE public.body_measurements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  measured_on date NOT NULL,
  weight_kg numeric(5,1) CHECK (weight_kg BETWEEN 20 AND 400),
  waist_cm numeric(5,1) CHECK (waist_cm BETWEEN 20 AND 300),
  chest_cm numeric(5,1) CHECK (chest_cm BETWEEN 20 AND 300),
  hips_cm numeric(5,1) CHECK (hips_cm BETWEEN 20 AND 300),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, measured_on),
  CHECK (num_nonnulls(weight_kg, waist_cm, chest_cm, hips_cm) > 0)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.body_measurements TO authenticated;
GRANT ALL ON public.body_measurements TO service_role;
ALTER TABLE public.body_measurements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own body measurements" ON public.body_measurements FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
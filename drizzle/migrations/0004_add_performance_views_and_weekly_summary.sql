CREATE VIEW public.exercise_lifts WITH (security_invoker = true) AS
SELECT s.id AS session_id,
       s.completed_at,
       e.item ->> 'name' AS exercise_name,
       e.item ->> 'group' AS muscle_group,
       CASE WHEN jsonb_typeof(e.item -> 'reps') = 'number' THEN (e.item ->> 'reps')::numeric::integer END AS reps,
       t.top_kg
FROM public.workout_sessions s
CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(s.exercises) = 'array' THEN s.exercises ELSE '[]'::jsonb END) AS e(item)
CROSS JOIN LATERAL (
  SELECT max((w.value #>> '{}')::numeric) AS top_kg
  FROM jsonb_array_elements(CASE WHEN jsonb_typeof(e.item -> 'weights') = 'array' THEN e.item -> 'weights' ELSE '[]'::jsonb END) AS w(value)
  WHERE jsonb_typeof(w.value) = 'number'
) AS t
WHERE t.top_kg > 0 AND e.item ->> 'name' IS NOT NULL;

CREATE VIEW public.personal_bests WITH (security_invoker = true) AS
WITH ranked AS (
  SELECT l.*,
         row_number() OVER (PARTITION BY l.exercise_name ORDER BY l.top_kg DESC, l.completed_at, l.session_id) AS best_rank,
         row_number() OVER (PARTITION BY l.exercise_name ORDER BY l.completed_at DESC, l.session_id) AS recent_rank
  FROM public.exercise_lifts l
)
SELECT exercise_name,
       max(muscle_group) FILTER (WHERE recent_rank = 1) AS muscle_group,
       max(top_kg) AS best_kg,
       max(reps) FILTER (WHERE best_rank = 1) AS best_reps,
       max(completed_at) FILTER (WHERE best_rank = 1) AS achieved_at,
       max(top_kg) FILTER (WHERE recent_rank = 1) AS last_kg,
       max(completed_at) AS last_at,
       count(*)::integer AS sessions
FROM ranked
GROUP BY exercise_name;

REVOKE ALL ON public.exercise_lifts, public.personal_bests FROM PUBLIC, anon;
GRANT SELECT ON public.exercise_lifts, public.personal_bests TO authenticated, service_role;

CREATE FUNCTION public.weekly_workout_summary(tz text, week_count integer DEFAULT 8)
RETURNS TABLE (week_start date, workouts integer, sets integer)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
  WITH weeks AS (
    SELECT (date_trunc('week', now() AT TIME ZONE tz)::date - 7 * n) AS week_start
    FROM generate_series(0, least(greatest(week_count, 1), 52) - 1) AS n
  ), logged AS (
    SELECT date_trunc('week', s.completed_at AT TIME ZONE tz)::date AS week_start, s.total_sets
    FROM public.workout_sessions s
    WHERE s.user_id = (SELECT auth.uid())
      AND s.completed_at >= ((SELECT min(w.week_start) FROM weeks w)::timestamp AT TIME ZONE tz)
  )
  SELECT w.week_start, count(l.week_start)::integer, coalesce(sum(l.total_sets), 0)::integer
  FROM weeks w LEFT JOIN logged l ON l.week_start = w.week_start
  GROUP BY w.week_start
  ORDER BY w.week_start DESC
$$;

REVOKE ALL ON FUNCTION public.weekly_workout_summary(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.weekly_workout_summary(text, integer) TO authenticated, service_role;
CREATE TABLE public.user_preferences (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  unit_system text NOT NULL DEFAULT 'metric' CHECK (unit_system IN ('metric', 'imperial')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.user_preferences TO authenticated;
GRANT ALL ON public.user_preferences TO service_role;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own unit preference" ON public.user_preferences FOR ALL TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

ALTER TABLE public.body_measurements
  ADD COLUMN weight_kg_precise numeric(6,2) CHECK (weight_kg_precise BETWEEN 20 AND 400),
  ADD COLUMN waist_cm_precise numeric(6,2) CHECK (waist_cm_precise BETWEEN 20 AND 300),
  ADD COLUMN chest_cm_precise numeric(6,2) CHECK (chest_cm_precise BETWEEN 20 AND 300),
  ADD COLUMN hips_cm_precise numeric(6,2) CHECK (hips_cm_precise BETWEEN 20 AND 300);
UPDATE public.body_measurements SET
  weight_kg_precise = weight_kg,
  waist_cm_precise = waist_cm,
  chest_cm_precise = chest_cm,
  hips_cm_precise = hips_cm;
COMMENT ON COLUMN public.body_measurements.weight_kg IS 'DEPRECATED: read weight_kg_precise; kept in sync for earlier app versions.';
COMMENT ON COLUMN public.body_measurements.waist_cm IS 'DEPRECATED: read waist_cm_precise; kept in sync for earlier app versions.';
COMMENT ON COLUMN public.body_measurements.chest_cm IS 'DEPRECATED: read chest_cm_precise; kept in sync for earlier app versions.';
COMMENT ON COLUMN public.body_measurements.hips_cm IS 'DEPRECATED: read hips_cm_precise; kept in sync for earlier app versions.';
ALTER TABLE public.user_preferences ADD COLUMN theme_mode text NOT NULL DEFAULT 'dark' CHECK (theme_mode IN ('light', 'dark'));
GRANT SELECT, INSERT, UPDATE ON public.user_preferences TO authenticated;
GRANT ALL ON public.user_preferences TO service_role;
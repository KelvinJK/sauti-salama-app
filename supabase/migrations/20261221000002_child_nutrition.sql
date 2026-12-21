-- Sprint 2: child nutrition planner.
-- Signed-in, registered adults keep their intake and generated weekly timetables here. Guests keep the
-- same data only in the encrypted on-device vault; nothing is sent to the server while signed out.

CREATE TABLE public.child_nutrition_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  child_record_id uuid REFERENCES public.health_records(id) ON DELETE SET NULL,
  age_months smallint NOT NULL CHECK (age_months BETWEEN 0 AND 71),
  breastfeeding_status text NOT NULL CHECK (breastfeeding_status IN ('exclusive','partial','none')),
  allergies text[] NOT NULL DEFAULT '{}' CHECK (cardinality(allergies) <= 12),
  budget_tier text NOT NULL CHECK (budget_tier IN ('low','moderate','flexible')),
  region text NOT NULL CHECK (region IN ('dar_coastal','lake','northern','southern','central')),
  has_fridge boolean NOT NULL DEFAULT false,
  pantry_items text[] NOT NULL DEFAULT '{}' CHECK (cardinality(pantry_items) <= 40),
  updated_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.child_nutrition_profiles IS 'Child meal-planner intake. One row per child (or per unlinked age entry) per user.';
CREATE INDEX child_nutrition_profiles_user ON public.child_nutrition_profiles(user_id, updated_at DESC);
-- One profile per linked child; unlinked entries are free-standing.
CREATE UNIQUE INDEX child_nutrition_profiles_child ON public.child_nutrition_profiles(user_id, child_record_id) WHERE child_record_id IS NOT NULL;

CREATE TABLE public.weekly_timetables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.child_nutrition_profiles(id) ON DELETE CASCADE,
  week_start date NOT NULL,
  age_band text NOT NULL CHECK (age_band IN ('0-6m','6-8m','9-11m','12-23m','2-5y')),
  language text NOT NULL CHECK (language IN ('en','sw')),
  plan_json jsonb NOT NULL,
  shopping_list_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  prep_ahead_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  diversity_score smallint NOT NULL DEFAULT 0 CHECK (diversity_score BETWEEN 0 AND 8),
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.weekly_timetables IS 'Generated 7-day child meal timetables, shopping lists and prep-ahead guides.';
CREATE INDEX weekly_timetables_user ON public.weekly_timetables(user_id, created_at DESC);
CREATE INDEX weekly_timetables_profile ON public.weekly_timetables(profile_id, week_start DESC);

-- Same grants as health_records: authenticated users through RLS, service_role for admin jobs only.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.child_nutrition_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.weekly_timetables TO authenticated;
GRANT ALL ON public.child_nutrition_profiles TO service_role;
GRANT ALL ON public.weekly_timetables TO service_role;
REVOKE ALL ON public.child_nutrition_profiles FROM anon;
REVOKE ALL ON public.weekly_timetables FROM anon;

ALTER TABLE public.child_nutrition_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_timetables ENABLE ROW LEVEL SECURITY;

-- Own rows only, registered adults only (private.registered_adult(), as on health_records).
-- A linked child must be the user's own child record.
CREATE POLICY own_nutrition_profiles ON public.child_nutrition_profiles FOR ALL TO authenticated
  USING (user_id = auth.uid() AND private.registered_adult())
  WITH CHECK (
    user_id = auth.uid() AND private.registered_adult()
    AND (child_record_id IS NULL OR EXISTS (
      SELECT 1 FROM public.health_records r
      WHERE r.id = child_record_id AND r.user_id = auth.uid() AND r.kind = 'child'))
  );

-- A timetable must hang off the user's own profile.
CREATE POLICY own_weekly_timetables ON public.weekly_timetables FOR ALL TO authenticated
  USING (user_id = auth.uid() AND private.registered_adult())
  WITH CHECK (
    user_id = auth.uid() AND private.registered_adult()
    AND EXISTS (SELECT 1 FROM public.child_nutrition_profiles p WHERE p.id = profile_id AND p.user_id = auth.uid())
  );

-- Sprint 5: clinician sign-off audit trail and anonymous impact counters.

-- ---------------------------------------------------------------------------
-- Reviewer role check. Caller-only, like private.is_admin().
-- ---------------------------------------------------------------------------
CREATE FUNCTION private.is_reviewer() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role IN ('admin', 'clinician')
  )
$$;
REVOKE ALL ON FUNCTION private.is_reviewer() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_reviewer() TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- content_reviews: one row per sign-off decision. Append-only: there are no
-- UPDATE or DELETE policies, so a decision is changed by recording a new one.
-- The newest row for an item is its current review state.
-- ---------------------------------------------------------------------------
CREATE TABLE public.content_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type text NOT NULL CHECK (content_type IN ('article', 'knowledge', 'nutrition', 'facility')),
  content_id text NOT NULL CHECK (char_length(content_id) BETWEEN 1 AND 200),
  review_status text NOT NULL CHECK (review_status IN ('draft', 'in_review', 'approved')),
  reviewer_name text NOT NULL CHECK (char_length(btrim(reviewer_name)) BETWEEN 2 AND 120),
  reviewer_license text NOT NULL CHECK (char_length(btrim(reviewer_license)) BETWEEN 2 AND 120),
  source_citation text NOT NULL CHECK (char_length(btrim(source_citation)) BETWEEN 2 AND 1000),
  review_notes text CHECK (review_notes IS NULL OR char_length(review_notes) <= 4000),
  reviewed_at date NOT NULL DEFAULT CURRENT_DATE,
  next_review_date date,
  -- Nullable so a reviewer can delete their account; the insert policy requires it to be the caller.
  reviewed_by uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (next_review_date IS NULL OR next_review_date > reviewed_at)
);
CREATE INDEX content_reviews_item_idx ON public.content_reviews (content_type, content_id, created_at DESC);

ALTER TABLE public.content_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Reviewers read the audit trail" ON public.content_reviews
  FOR SELECT TO authenticated
  USING (private.is_reviewer());

CREATE POLICY "Reviewers record their own decisions" ON public.content_reviews
  FOR INSERT TO authenticated
  WITH CHECK (private.is_reviewer() AND reviewed_by = auth.uid() AND reviewed_at = CURRENT_DATE);

-- Supabase grants every privilege on new tables by default. TRUNCATE ignores row-level security,
-- so take them all back before granting only what reviewers need.
REVOKE ALL ON public.content_reviews FROM anon, authenticated;
GRANT SELECT, INSERT ON public.content_reviews TO authenticated;

-- The current review of every item, for everyone (the app shows it under each article).
-- Leaves out who pressed the button and the private notes.
CREATE FUNCTION public.published_content_reviews()
RETURNS TABLE (
  content_type text,
  content_id text,
  review_status text,
  reviewer_name text,
  reviewer_license text,
  source_citation text,
  reviewed_at date,
  next_review_date date
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT DISTINCT ON (r.content_type, r.content_id)
    r.content_type, r.content_id, r.review_status, r.reviewer_name, r.reviewer_license,
    r.source_citation, r.reviewed_at, r.next_review_date
  FROM public.content_reviews r
  ORDER BY r.content_type, r.content_id, r.created_at DESC
$$;
REVOKE ALL ON FUNCTION public.published_content_reviews() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.published_content_reviews() TO anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- impact_events: anonymous counters for partner reporting.
-- No user id, no IP address, no free text: every column is a fixed choice.
-- Written only by the server (service role); read only by admins.
-- ---------------------------------------------------------------------------
CREATE TABLE public.impact_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_type text NOT NULL CHECK (event_type IN (
    'learn_view', 'nutrition_plan_generated', 'assistant_query_topic',
    'urgent_help_opened', 'facility_viewed', 'referral_note_created'
  )),
  topic text CHECK (topic IS NULL OR topic IN (
    'reproductive', 'menstrual', 'maternal', 'child', 'nutrition',
    'clinical_safety', 'child_nutrition', 'mental_health', 'gbv_safety', 'care_navigation',
    'urgent', 'refusal', 'unanswered',
    'maternity', 'antenatal', 'postnatal', 'family_planning', 'child_health', 'emergency'
  )),
  region text CHECK (region IS NULL OR region IN ('dar_coastal', 'lake', 'northern', 'southern', 'central')),
  language text NOT NULL CHECK (language IN ('en', 'sw')),
  created_date date NOT NULL DEFAULT CURRENT_DATE
);
CREATE INDEX impact_events_date_idx ON public.impact_events (created_date);

ALTER TABLE public.impact_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins read impact counters" ON public.impact_events
  FOR SELECT TO authenticated
  USING (private.is_admin());

REVOKE ALL ON public.impact_events FROM anon, authenticated;
GRANT SELECT ON public.impact_events TO authenticated;

-- Grouped counts for the admin dashboard. SECURITY INVOKER: row-level security
-- still applies, so anyone who is not an admin gets no rows.
CREATE FUNCTION public.impact_summary(from_date date, to_date date)
RETURNS TABLE (
  created_date date,
  event_type text,
  topic text,
  region text,
  language text,
  events bigint
)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT e.created_date, e.event_type, e.topic, e.region, e.language, count(*)
  FROM public.impact_events e
  WHERE e.created_date BETWEEN from_date AND to_date
  GROUP BY 1, 2, 3, 4, 5
  ORDER BY 1, 2
$$;
REVOKE ALL ON FUNCTION public.impact_summary(date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.impact_summary(date, date) TO authenticated, service_role;

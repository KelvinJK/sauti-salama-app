-- Facility verification provenance: a "Verified" badge must say when, by whom and how.
ALTER TABLE public.facilities
  ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS verified_by TEXT,
  ADD COLUMN IF NOT EXISTS verification_source TEXT;

COMMENT ON COLUMN public.facilities.verified_at IS 'When the listing details were last checked.';
COMMENT ON COLUMN public.facilities.verified_by IS 'Name and role of the person who checked them.';
COMMENT ON COLUMN public.facilities.verification_source IS 'How they were checked, e.g. phone call to the facility or a Ministry of Health register.';

-- Specialty institutes are not maternal or child care facilities: remove them from the directory.
DELETE FROM public.facilities
WHERE name IN ('Jakaya Kikwete Cardiac Institute (JKCI)', 'Muhimbili Orthopaedic Institute (MOI)');

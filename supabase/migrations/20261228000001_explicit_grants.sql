-- Hosted Supabase grants signed-in users every privilege on new tables, so this was never written
-- down. A plain Postgres does not. Row-level security ("Admins manage facilities") still decides
-- who can write: only admins.
GRANT INSERT, UPDATE, DELETE ON public.facilities TO authenticated;

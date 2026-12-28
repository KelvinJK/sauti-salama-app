-- The database roles the app's row-level security rules expect. Safe to run again.
-- anon: visitors. authenticated: signed-in people. service_role: trusted server code only.
-- authenticator: what the data API logs in as; it can only switch to one of the three above.
DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated', 'service_role'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('CREATE ROLE %I NOLOGIN NOINHERIT', r);
    END IF;
  END LOOP;
  -- The sign-in service grants its tables to a role with this name; it needs no login here.
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'postgres') THEN
    CREATE ROLE postgres NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticator') THEN
    CREATE ROLE authenticator LOGIN NOINHERIT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'supabase_auth_admin') THEN
    CREATE ROLE supabase_auth_admin LOGIN NOINHERIT;
  END IF;
END $$;
ALTER ROLE service_role BYPASSRLS;
GRANT anon, authenticated, service_role TO authenticator;
ALTER ROLE authenticator PASSWORD :'api_password';
ALTER ROLE supabase_auth_admin PASSWORD :'auth_password';

CREATE SCHEMA IF NOT EXISTS auth AUTHORIZATION supabase_auth_admin;
CREATE SCHEMA IF NOT EXISTS extensions;
SELECT format('ALTER ROLE supabase_auth_admin IN DATABASE %I SET search_path = auth', current_database()) \gexec
SELECT format('ALTER ROLE authenticator IN DATABASE %I SET statement_timeout = ''8s''', current_database()) \gexec
SELECT format('GRANT CREATE, CONNECT ON DATABASE %I TO supabase_auth_admin', current_database()) \gexec

GRANT USAGE ON SCHEMA public, extensions TO anon, authenticated, service_role;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
-- Unlike hosted Supabase, visitors and signed-in people get nothing on a new table until a
-- migration grants it. Only trusted server code does.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;

CREATE SCHEMA IF NOT EXISTS app_meta;
CREATE TABLE IF NOT EXISTS app_meta.migrations (
  version text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);

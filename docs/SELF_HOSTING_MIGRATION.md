# Moving off Vercel and hosted Supabase

Sauti Salama runs on Vercel and Supabase today. Nothing in the code depends on either beyond two
places, so moving is a configuration change, not a rewrite:

| What | Where it lives | Vercel / Supabase coupling |
|---|---|---|
| Web server | Nitro output (`.output/`), built by `vite build` | Preset only: `vercel` when the `VERCEL` variable is set, otherwise `node` (`vite.config.ts`). No `@vercel/*` packages |
| Every database query and sign-in call | `src/lib/repositories/` | Supabase JS client. Pages, components and server functions only call the repositories (`src/test/repository-boundary.test.ts` fails otherwise) |
| Client construction and session check | `src/integrations/supabase/` | Supabase URL and keys from environment variables |
| Schema, row-level security, functions | `supabase/migrations/` | Plain Postgres SQL plus Supabase's `auth.uid()` and `auth.users` |

The container image is self-contained: `Dockerfile` builds with Bun and runs `node .output/server/index.mjs`
on Node 22, with the `node` preset.

## The five steps

### 1. Run the app in a container (keep hosted Supabase)

```bash
cp .env.example .env                # production values: VITE_SUPABASE_*, SUPABASE_*, SUPABASE_SERVICE_ROLE_KEY
docker compose up -d --build
curl -fsS http://localhost:3000/ >/dev/null && echo up
```

`VITE_` values are build arguments (baked into the browser bundle); `docker-compose.yml` passes them
from `.env`. Server values (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
`LLM_API_KEY`) are read at runtime.

### 2. Put it behind a reverse proxy with TLS

Use `nginx/sauti-salama.conf`. It serves `app.sautisalama.health` and `sautisalama.health` from the
same container (the app picks the site from the host name, so `Host` and `X-Forwarded-Host` must be
passed through). Then `certbot --nginx` for the three host names. Keep the region choice in mind:
Vercel runs in Dublin next to the database today; a server far from the database makes every page slower.

### 3. Move the database (only if leaving hosted Supabase)

Self-hosted Supabase (Docker) keeps Auth, PostgREST and row-level security working unchanged:

```bash
supabase db dump --linked -f schema.sql            # or apply supabase/migrations/ in order
supabase db dump --linked --data-only -f data.sql
psql "$NEW_DATABASE_URL" -f schema.sql -f data.sql
```

Auth users live in the `auth` schema: include it in the data dump so sign-ins and `user_id`
references survive. Re-run `npm run ingest:context` against the new database for the knowledge base.

### 4. Point the app at the new backend

Change `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`
and `SUPABASE_SERVICE_ROLE_KEY`, rebuild the image, and update the Auth site URL and redirect URLs on the
new backend. If you replace Supabase with a different Postgres API instead, rewrite the files in
`src/lib/repositories/` (each is a few small functions) and `src/integrations/supabase/`; nothing else
imports the client. Row-level security in `supabase/migrations/` must then be enforced by the new API.

### 5. Verify, then switch DNS

- `npm test` and `npm run build` pass; `docker compose ps` shows the container healthy.
- Sign up, save a record, export, delete the account; guest records move after sign-in.
- `/app/urgent` works offline after one visit (service worker).
- `/app/admin-review` and `/app/admin-impact` load for staff accounts.
- Lower the DNS TTL a day ahead, switch the A records, and keep Vercel running until traffic has moved.

## Data location

Moving hosts can change where personal data is processed. Update `src/lib/compliance-status.ts`,
`/privacy` and `docs/DATA_PROTECTION.md` (hosting location, cross-border transfer) before switching,
and check whether the PDPC transfer authorization still applies.

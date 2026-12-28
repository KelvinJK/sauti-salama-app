# Sauti Salama backend without hosted Supabase

Three small open-source services in front of Postgres. The app's code is unchanged: it gets a new
address and new keys.

| Part                       | What it does                                                          |
| -------------------------- | --------------------------------------------------------------------- |
| Postgres (with `pgvector`) | All data and the row-level security rules from `supabase/migrations/` |
| `auth` (GoTrue)            | Sign-up, sign-in, codes, password resets                              |
| `api` (PostgREST)          | Reads and writes, checked by row-level security                       |
| `gateway` (Caddy)          | One local address for both; also serves the email designs             |

Emails go out through Cloudflare Email Sending (SMTP).

## On your computer (development, made-up data only)

Needs Docker or OrbStack, and Postgres with `pgvector` and an empty `sauti_salama_dev` database.

```bash
node selfhost/make-env.mjs dev
selfhost/setup.sh          # run again any time; applies only missing migrations
```

- Backend: http://127.0.0.1:55621. Emails are caught at http://127.0.0.1:55634, never sent.
- App `.env`: set `VITE_SUPABASE_URL` and `SUPABASE_URL` to the backend address,
  `VITE_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_PUBLISHABLE_KEY` to `ANON_KEY`, and
  `SUPABASE_SERVICE_ROLE_KEY` to `SERVICE_ROLE_KEY`, all from `selfhost/.env`.
- Stop: `docker compose -f selfhost/docker-compose.yml --profile dev down`

## Production

1. On the server: `node selfhost/make-env.mjs production https://api.sautisalama.health`, put the
   Cloudflare API token (Email Sending: Edit only) in `SMTP_PASS`, then `selfhost/setup.sh`.
   Postgres runs in its own container and volume. Everything listens on 127.0.0.1 only.
2. Point the server's web server at `127.0.0.1:55621` for `api.sautisalama.health`, with TLS, and
   add the DNS record in Cloudflare. It must pass the visitor's address in `X-Forwarded-For`.
3. Run `selfhost/backup.sh --verify` (it tests a restore), then schedule `selfhost/backup.sh` nightly.
   `selfhost/pull-backup.sh` keeps an encrypted copy on a Mac: matching checksum, 14 days, passphrase in the
   Keychain. To restore: `pull-backup.sh --decrypt FILE | pg_restore -d NEW_DATABASE`.
4. Copy the data: `auth.users` and `auth.identities` first (password hashes carry over), then the
   `public` tables. Compare row counts on both sides.
5. Update the hosting location in `src/lib/compliance-status.ts`, `/privacy` and
   `docs/DATA_PROTECTION.md`.
6. Change the five variables in the app's hosting, redeploy, and test sign-up, reset, records,
   export and account deletion. Everyone signs in again once.
7. Keep the hosted Supabase project for two weeks as a fallback, then delete it.

Never commit `selfhost/.env`. Changing `JWT_SECRET` signs everyone out and replaces both keys.

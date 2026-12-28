# Production go-live checklist

Sauti Salama runs on infrastructure the team owns:

| Environment | App hosting | Database / auth |
|---|---|---|
| Production | Vercel, Production environment (`app.sautisalama.health`, `sautisalama.health`) | Supabase project `sauti-salama` (`ptqifqwcpnfvpbfbmwdm`, EU / Ireland) |
| Previews (pull requests) | Vercel, Preview environment | A separate Supabase project (never production) |
| Local development | `bun run dev` | `supabase start` (Docker on your machine) |

Never put production keys in Preview or local `.env` files.

## 1. Vercel environment variables

Settings → Environment Variables. One set for **Production**, one for **Preview**, each with values from
its own Supabase project. `VITE_` values are compiled into the browser bundle and are public.

| Variable | Required | Value / notes |
|---|---|---|
| `VITE_SUPABASE_URL` | Yes | `https://<ref>.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes | `sb_publishable_…` — public by design, protected by row-level security |
| `SUPABASE_URL` | Yes | Same as `VITE_SUPABASE_URL`, for server functions |
| `SUPABASE_PUBLISHABLE_KEY` | Yes | Same as `VITE_SUPABASE_PUBLISHABLE_KEY` |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | `sb_secret_…` — **Production only, Sensitive.** Account deletion and writing the anonymous impact counts. Never `VITE_`, never Preview |
| `VITE_SAUTI_API_URL` | Optional | External courses API. Unset: the app shows its built-in library with no errors |
| `VITE_ENABLE_PHONE_AUTH` | Optional | `true` shows the Phone + SMS code tab on `/auth`. Turn on **only after** §3 Phone is done |
| `VITE_MMAMA_NUMBER` | Optional | m-mama's public number, once confirmed with the programme. Unset: shown as "number pending" |
| `VITE_ASSISTANT_SERVER_RAG` | Optional | `true` offers signed-in users opt-in server answers. Needs `LLM_API_KEY` |
| `LLM_API_KEY` (or `ANTHROPIC_API_KEY`) | Optional | **Sensitive.** Only for the opt-in assistant answers. Questions go to Anthropic (USA): keep `/privacy` accurate |
| `LLM_MODEL` | Optional | Defaults to `claude-opus-5-5` |
| `VITE_SEASONAL_THEME` | Optional | `none` hides holiday graphics, `december` always shows them; unset shows them in December only |

After changing a `VITE_` variable, redeploy: it is baked in at build time.

## 2. Database

```bash
supabase link --project-ref <ref>
supabase db push --dry-run   # must say "Remote database is up to date"
supabase db push             # applies new files in supabase/migrations/
supabase db advisors --linked --type security
npm run ingest:context       # with SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY set: loads docs/context/ into knowledge_*
```

- [x] Migrations through `20261221000003_knowledge_base.sql` applied to production (2026-12-21)
- [ ] `20261222000001_reviews_and_impact.sql` (clinician sign-offs, anonymous impact counts)
- [x] Knowledge base ingested (6 documents, 25 sections)
- [ ] Security Advisor shows no function or RLS warnings
- [ ] `POST https://<ref>.supabase.co/rest/v1/rpc/has_role` returns 404

## 3. Supabase Auth (production project)

- [x] Site URL `https://app.sautisalama.health`
- [x] Redirect URLs `https://app.sautisalama.health/**`, `https://sautisalama.health/**`, `https://www.sautisalama.health/**`
- [x] Passwords: minimum 8 characters, letters and digits
- [x] TOTP MFA enabled
- [ ] **Custom SMTP** (Authentication → Emails → SMTP). Supabase's built-in mailer only delivers to project
      team members, so confirmation and reset emails do not reach users without it. Use a sender on
      `sautisalama.health` with SPF, DKIM and DMARC records
- [ ] Then turn on **Confirm email** (Authentication → Sign In / Providers → Email)
- [ ] Email templates: include the 6-digit `{{ .Token }}` in the confirmation email (the app asks for the code)
- [ ] **Phone**: enable the Phone provider with an SMS provider that delivers to Tanzanian networks
      (Twilio, MessageBird, Vonage or Textlocal are built in; Africa's Talking or Beem need the Send SMS hook).
      Test with a real `+255` number, then set `VITE_ENABLE_PHONE_AUTH=true`
- [ ] Rate limits (Authentication → Rate Limits): keep SMS and email sends low enough to prevent abuse
- [ ] Google sign-in (optional): OAuth credentials under Providers → Google
- [ ] Leaked-password protection (paid plan)

## 4. Privacy and compliance (Tanzania PDPA 2022)

- [ ] Register Sauti Salama as a data controller with the **Personal Data Protection Commission (PDPC)**
- [ ] Obtain PDPC authorization for transferring personal data outside Tanzania (EU hosting)
- [ ] Update `src/lib/compliance-status.ts` as each is granted; `/privacy` and `docs/DATA_PROTECTION.md` follow
- [ ] Legal review of `/privacy`, `/data-protection` and `/terms` by a Tanzanian adviser
- [ ] Sign the Supabase and Vercel data processing agreements

## 5. Clinical sign-off

- [ ] A licensed Tanzanian clinician reviews the health library, danger signs, nutrition dataset and
      `docs/context/` knowledge base; a native Kiswahili speaker reviews the Kiswahili
- [ ] Give each reviewer the `clinician` role (SQL editor, service role):
      `insert into public.user_roles (user_id, role) values ('<user uuid>', 'clinician');`
      Confirm their registration (MCT, TNMC or TFNC) before you do
- [ ] Reviewers sign off at `/app/admin-review`. An approval shows as "Clinically reviewed" across the app
      straight away, with no deploy; it lapses on its next review date (default 12 months)
- [ ] Until then every item shows "Pilot content: not yet clinically reviewed" — leave it on

## 6. Vercel project

- [x] Domains `app.sautisalama.health` and `sautisalama.health` on Production
- [ ] Deployment Protection covers previews only, so production is public
- [ ] Revoke the "Protection Bypass for Automation" secret created during testing
- [ ] Vercel Hobby is for non-commercial use; move to Pro if the project is commercial or funded

## 7. After each merge to `main`

- [ ] Production build succeeds; typecheck, tests and `npm run ingest:context -- --check` pass in CI
- [ ] Browser bundle references only the production Supabase project
- [ ] `/learn` and `/app/learn` load with no `ERR_CONNECTION_REFUSED` in the console
- [ ] Offline: install the app, go offline, open `/app/urgent` — danger signs and 112 show; the offline banner appears
- [ ] Sign up, profile save, journal save, care navigation, data export and account deletion all work
- [ ] Guest → account: records and the child meal plan move after signing in

## 8. Self-hosting instead of Vercel

See `docs/SELF_HOSTING_MIGRATION.md`.

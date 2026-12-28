# Data protection and privacy

Sauti Salama processes **sensitive personal data** (health, reproductive and pregnancy information, and
information about users' children) under Tanzania's **Personal Data Protection Act, 2022 (PDPA)**.
This document records what is stored, where, on what lawful basis, and how it is protected.
The public summary is at `/privacy` and `/data-protection`.

> Legal review: this is the team's working record, not legal advice. Have it checked by a Tanzanian
> data protection adviser before launch.

## Lawful basis

| Processing | Basis |
|---|---|
| Account, profile and health records | **Explicit consent** of the adult user, given at sign-up (terms + privacy checkbox, recorded in `profiles.terms_accepted_at`). Withdrawn by deleting the account. |
| Child profiles, growth and meal plans | Consent of the parent or carer who enters them |
| Guest (device-only) records, reminders, on-device assistant | Not processed by Sauti Salama: they never leave the device |
| Sign-in security, rate limiting, abuse prevention | Necessary to provide the service securely |

No sale of personal data, no advertising, no sharing with facilities. Referrals stay off until a
consent-based sharing process exists.

## What is stored

| Data | Where | Who can read it |
|---|---|---|
| Email or phone number, password hash | `auth` tables in our own Postgres | The user; administrators of our server |
| Profile: display name, language, birth date, terms acceptance time | `public.profiles` | Only the owner (row-level security) |
| Health records: cycle, journal, mood check-ins, pregnancy, antenatal, postnatal, child, growth | `public.health_records` | Only the owner, and only after adult registration with consent |
| Child meal planner: nutrition profile and weekly timetables | `public.child_nutrition_profiles`, `public.weekly_timetables` | Only the owner |
| Roles | `public.user_roles` | Only the owner (read-only); assigned server-side, never from user-editable metadata |
| Facility directory, knowledge base | `public.facilities`, `public.knowledge_*` | Public read; editable by admins |
| Guest records and meal plan (not signed in) | Encrypted vault in the browser (IndexedDB, AES-GCM, PIN-derived key) | Only on that device; never sent to the server |
| Offline copies of public screens and guides | Browser CacheStorage (service worker) | Public content only — see "Offline storage" |
| Clinician sign-offs: decision, reviewer name and licence, source, notes, dates | `public.content_reviews` (append-only) | Admins and clinicians; the public sees the decision, name, licence and dates, never the notes or the reviewer's account |
| Anonymous impact counts: action, topic, broad zone, language, date | `public.impact_events` | Admins only; written only by the server — see "Anonymous impact counts" |

## Adults only, and adolescents

- Accounts require age **18+**, enforced by a database trigger; records can only be saved after adult
  registration with consent. Phone sign-up carries the same birth date and consent check.
- We do not knowingly collect personal data from people under 18. An account found to belong to a minor
  is deleted.
- Adolescents can use the public library, urgent help and the on-device assistant without providing
  personal data. Safeguarding pathways shown in-app: 112, child helpline **116** (C-Sema), WLAC and the
  Police Gender and Children's Desk.

## Cross-border transfer and registration

| Item | Status | Where to change it |
|---|---|---|
| Database and sign-in | Our own server at Hostinger, United Kingdom | `selfhost/` |
| Server functions | Vercel, Dublin (`dub1`) | `vite.config.ts` |
| SMS codes (only if `VITE_ENABLE_PHONE_AUTH=true`) | SMS provider configured in the sign-in service | `selfhost/docker-compose.yml` |
| Optional assistant server answers (only if `VITE_ASSISTANT_SERVER_RAG=true` and the user opts in) | Question text sent to Anthropic, USA; never records | Vercel env |
| PDPC registration as data controller | Granted (confirmed by the owner, 28 December 2026) | `src/lib/compliance-status.ts` |
| PDPC authorization for transfer outside Tanzania | Granted (confirmed by the owner, 28 December 2026) | `src/lib/compliance-status.ts` |

Keep `compliance-status.ts` truthful: the public pages read it directly.

## Safeguards

- **Row-level security** on every personal table; users can only read and change their own rows.
- **Private policy helpers** in a non-exposed `private` schema that only check the signed-in user.
- **Secrets stay on the server**: the service role key is used only by account deletion (and the
  knowledge ingest script, run by operators) and is never sent to the browser.
- **On-device PIN lock** for sensitive records; automatic re-lock after 5 minutes in the background;
  5 wrong PINs → 30-second wait.
- **Quick exit** and urgent-help guidance for users in unsafe situations.
- **Transport**: HTTPS only in production.

## Offline storage (service worker)

`public/sw.js` caches only:
- hashed build files (`/assets/*`), icons, the manifest and Google Fonts;
- an allowlist of public app screens, fetched by the worker itself with `credentials: "omit"`.

It never caches: anything from the backend or another origin, server functions (`/_serverFn`), `/api`,
`/auth`, `/reset-password`, non-GET requests, or live page responses. Private data stays in the encrypted
IndexedDB vault or the authenticated session. Any change to `sw.js` needs a privacy review.

## Care reminders

Antenatal (WHO 8-contact) and Tanzania EPI reminders are computed in the browser
(`src/lib/care-reminders.ts`) and handed to the user's own calendar as an `.ics` file. No dates are
stored and no SMS is sent. A "discreet titles" option removes health details from calendar entries.

## User rights (PDPA)

| Right | How |
|---|---|
| Access and portability | Profile → **Download my data**: profile, every health record kind, nutrition profiles, weekly timetables and roles (`src/lib/account-export.ts`). Guests: **Download data on this device**. |
| Correction | Edit profile and records at any time |
| Erasure | Profile → **Delete account** deletes the auth user (records cascade) and wipes the private vault on that device. Guests: **Delete data on this device** wipes every vault entry, including the PIN. |
| Withdraw consent / object | Delete the account, or contact the team |
| Complaint | Personal Data Protection Commission (PDPC), Tanzania |

Tests: `src/test/privacy-and-export.test.ts` fails if a migration adds a user-owned table that the export
does not include, and checks that the device wipe removes every vault entry.

Backups are kept on the server and, encrypted, on the administrator's computer in Tanzania.
Deleted data may persist in our nightly database backups until they expire (14 days) under the backup
retention.

## Anonymous impact counts

Six actions are counted for partner and Ministry reporting: `learn_view`, `nutrition_plan_generated`,
`assistant_query_topic`, `urgent_help_opened`, `facility_viewed`, `referral_note_created`.

- Each row holds only the event type, an optional topic from a fixed list, an optional broad zone
  (five zones, never a district or facility), the app language and the date. Database `CHECK`
  constraints refuse anything else; `src/test/impact.test.ts` fails if a column is added.
- No user id, session, IP address, user agent or typed text. The server function that records an
  event reads nothing from the request. For the assistant only the kind of answer is recorded
  (urgent, refusal, unanswered, or the topic of its first source), never the question.
- Not sent when offline, or when the browser sends Global Privacy Control or Do Not Track.
- Admins read grouped counts. CSV and JSON exports show any count below 5 as `<5`.
- Because nothing identifies a person, the counts are not personal data under PDPA 2022; we still
  disclose them on `/privacy`.
- Anyone can send a count, so totals can be inflated by abuse. Treat them as indicative.

## Open items

- Legal review of `/privacy` and this document.
- Licensed clinician sign-off for health content (`review_status`).
- Custom SMTP so confirmation and reset emails reach users.
- Leaked-password protection (paid Supabase plan).

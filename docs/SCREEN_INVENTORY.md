# Screen inventory — 2026-12-20

Two domains, one codebase (TanStack Start). `sautisalama.health` serves the public website;
`app.sautisalama.health` serves `/app/*`, `/auth` and `/reset-password` (see `src/lib/domains.ts`).

Roles: **guest** (records encrypted on the device behind a PIN), **registered adult 18+**
(records in Supabase, RLS per user), **admin** (`user_roles.role = 'admin'`), **clinician** (role exists, no screens yet).

## Public website (`sautisalama.health`)
| Route | Purpose |
|---|---|
| `/` | Landing: hero, modules, how it works, phone preview |
| `/features`, `/how-it-works`, `/about`, `/partners` | Marketing and trust pages |
| `/learn`, `/learn/$slug` | Public article library and article |
| `/learn/courses/$slug`, `/learn/courses/$slug/$lessonSlug` | Course cover and lesson |
| `/find-care` | Facility directory (public) |
| `/faq`, `/contact` | Help and bilingual contact form |
| `/privacy`, `/terms`, `/data-protection`, `/accessibility` | Policies |

## App (`app.sautisalama.health`)
| Route | Purpose | Guest | Account |
|---|---|---|---|
| `/app` | Welcome: language, create account or continue as guest | ✓ | ✓ |
| `/app/home` | Mood check-in, module cards | ✓ | ✓ |
| `/app/learn` | Library inside the app | ✓ | ✓ |
| `/app/cycle`, `/app/journal`, `/app/journal/new`, `/app/check-ins` | Track: cycle calendar, journal, mood history | PIN vault | cloud |
| `/app/pregnancy`, `/app/antenatal`, `/app/postnatal` | Maternal modules | PIN vault | cloud |
| `/app/children`, `/app/growth`, `/app/nutrition` | Child health | PIN vault | cloud |
| `/app/care`, `/app/find-care`, `/app/referrals` | Care hub, facility search, consented referral note | ✓ | ✓ |
| `/app/assistant` | Private Q&A over reviewed content | ✓ | ✓ |
| `/app/search`, `/app/menu`, `/app/profile` | Search, menu, profile & settings, export, delete | ✓ | ✓ |
| `/app/admin-contact`, `/app/admin-courses`, `/app/admin-facilities` | Admin inbox, course studio, facility review | – | admin |
| `/auth`, `/reset-password` | Sign in, sign up with email code, reset | ✓ | – |

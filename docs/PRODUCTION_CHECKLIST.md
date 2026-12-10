# Production configuration checklist

Sauti Salama is two services the team owns:

| Environment | Web app (this repo) | API and database ([sauti-api](../../sauti-api)) |
|---|---|---|
| Production | Vercel, Production environment | sauti-api at `https://api.sautisalama.health` with its own Postgres |
| Previews (pull requests) | Vercel, Preview environment | A separate staging API and database (never production) |
| Local development | `bun run dev` | `npm run start:dev` in sauti-api on port 3001, local Postgres |

Never point Preview or local builds at the production API, and never put production secrets in local `.env` files.

## 1. Web app environment variables

Vercel → Settings → Environment Variables, one value for **Production** and one for **Preview**.

| Variable | Value | Notes |
|---|---|---|
| `VITE_SAUTI_API_URL` | `https://api.sautisalama.health` (Preview: the staging API) | Public, compiled into the browser bundle at build time; redeploy after changing it |

The web app holds no secrets. Everything sensitive lives on the API.

## 2. API environment variables

Set these on the API host. See `sauti-api/.env.example`.

| Variable | Notes |
|---|---|
| `NODE_ENV` | `production`. Outside production the API returns sign-up codes and reset tokens in responses |
| `DATABASE_URL` | Postgres 15+ connection string. **Sensitive** |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | Long random values, different from each other and from staging. **Sensitive** |
| `CORS_ORIGIN` | The web app's origin(s), e.g. `https://app.sautisalama.health` |
| `APP_URL` | The web app's URL, used in password-reset links and the Google sign-in return |
| `RESEND_API_KEY`, `EMAIL_FROM` | Email delivery for sign-up codes, password resets and contact replies. **Sensitive** |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` | Google sign-in. Secret is **Sensitive** |
| `UPLOAD_DIR`, `CONTENT_UPLOAD_DIR` | Persistent storage for photos and content covers (keep across deploys) |

## 3. Database

Schema changes are made in sauti-api (`src/prisma/contract.prisma`) and applied there.

- [ ] A recent backup (`pg_dump`) exists before every schema change
- [ ] Seed data loaded once: `npm run seed`, `npm run seed:care`
- [ ] First administrator promoted with `npm run promote:admin`

## 4. Auth and email

- [ ] `RESEND_API_KEY` set and the sending domain verified, so users receive sign-up codes and reset emails
- [ ] Google OAuth credentials created in Google Cloud, with `GOOGLE_CALLBACK_URL` as an authorised redirect URI
- [ ] Passwords: minimum 8 characters (enforced by the API)

## 5. Vercel project

- [ ] Domains `app.sautisalama.health` and `sautisalama.health` on Production; DNS pointed to Vercel
- [ ] Deployment Protection covers previews only, so production is public
- [ ] Revoke the "Protection Bypass for Automation" secret created during testing
- [ ] Vercel Hobby is for non-commercial use; move to Pro if the project is commercial or funded
- [ ] Vercel function region close to the API's database

## 6. After merging to `main`

- [ ] Production build succeeds
- [ ] Browser bundle references only the production API URL
- [ ] Sign up, sign in, sign out, sign out everywhere, profile save, journal save, care navigation,
      data export and account deletion all work

## 7. Self-hosting instead of Vercel

```bash
cp .env.example .env      # VITE_SAUTI_API_URL=<your API URL>
docker compose up -d --build
```

Add `proxy_set_header X-Forwarded-Host $host;` to `nginx/sauti-salama.conf`.

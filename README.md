# Sauti Salama

Women's health, motherhood and family wellbeing for Tanzania, in English and Kiswahili.
Sauti Salama provides health information and care navigation only. It does not diagnose or treat.

Open source under the [MIT licence](LICENSE).

## What it does

- **Learn**: menstrual health, pregnancy week by week, antenatal and postnatal care, nutrition, family planning
- **Track**: private cycle log, journal, mood check-ins, pregnancy, child profiles and growth
- **Care**: verified facility directory, urgent-help guidance (emergency number 112), referrals shared only with consent
- **Privacy**: adults only (18+), owner-only access enforced by the API on every private record, data export and account deletion, an optional on-device PIN lock, and a device-only encrypted vault for guests

## Stack

| Layer | Technology |
|---|---|
| App | TanStack Start, React 19, Vite, Tailwind CSS 4 |
| Server | Nitro (Node.js); runs on Vercel or any Node/Docker host |
| Data, auth | [sauti-api](../sauti-api) (NestJS + Postgres): accounts, sessions, records, facilities, courses |
| Tests | Vitest |

## Run it on your computer

Requirements: [Bun](https://bun.sh) 1.3+ and a running [sauti-api](../sauti-api) (Postgres + `npm run start:dev`,
listening on port 3001 with `CORS_ORIGIN=http://localhost:3000` and `APP_URL=http://localhost:3000`).

```bash
git clone https://github.com/KelvinJK/sauti-salama-app.git
cd sauti-salama-app
bun install

cp .env.example .env     # VITE_SAUTI_API_URL=http://localhost:3001
bun run dev              # http://localhost:3000
```

Outside production the API returns sign-up codes and reset tokens in its responses (`devOtp`, `devResetToken`),
so you can test accounts without an email provider.

### Scripts

| Command | Description |
|---|---|
| `bun run dev` | Development server |
| `bun run build` | Production build (`.output/`) |
| `bun run start` | Run the production build |
| `bun run test` | Run tests |
| `bun run lint` | Lint |
| `bunx tsc --noEmit` | Type check |

## Database changes

The schema lives in sauti-api (`src/prisma/contract.prisma`); make database changes there.
Every route that returns personal data must be owner-scoped by an API guard.

`supabase/` holds the schema of the earlier Supabase version, kept for reference only. Nothing uses it.

## Deploy

**Vercel (current production).** Import the repo, add the environment variables listed in
[`docs/PRODUCTION_CHECKLIST.md`](docs/PRODUCTION_CHECKLIST.md) for Production and Preview, and push.

**Any server (Hostinger VPS, etc.).** Put the variables in `.env`, then:

```bash
docker compose up -d --build
```

Reverse-proxy your domain to port 3000 (example: `nginx/sauti-salama.conf`).
`VITE_SAUTI_API_URL` is compiled into the browser bundle at build time, so rebuild after changing it.
On the API, set `CORS_ORIGIN` to include this site's origin and `APP_URL` to this site's URL
(used for password-reset links and the Google sign-in return).

## Documentation

- [Production checklist](docs/PRODUCTION_CHECKLIST.md)
- [Data protection and privacy](docs/DATA_PROTECTION.md)
- [Digital Public Goods alignment](docs/DPG_ALIGNMENT.md)
- [Contributing](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Security policy](SECURITY.md)

## Licence

[MIT](LICENSE). Health content is informational and must be reviewed by qualified clinicians before reuse.

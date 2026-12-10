# Data protection and privacy

Sauti Salama processes sensitive personal data (health and reproductive information).
This document describes what is stored, where, and how it is protected.

## What is stored

| Data | Where | Who can read it |
|---|---|---|
| Email and password hash (scrypt), sessions | sauti-api `User` and `AuthToken` tables | The user; database administrators. Password hashes are never returned by the API |
| Profile: display name, language, birth date, terms acceptance time | `Profile` | Only the owner (API guard) |
| Health records: cycle, journal, mood check-ins, pregnancy, antenatal, postnatal, child, growth | `HealthRecord` | Only the owner, and only after adult registration with consent |
| Roles | `UserRole` | Only the owner (read-only); assigned server-side, never from user-editable metadata |
| Facility directory | `Facility` | Public (verified entries only); editable by admins |
| Guest records (not signed in) | Encrypted vault in the browser (IndexedDB, AES-GCM, PIN-derived key) | Only on that device; never sent to the server |

## Safeguards

- **Owner-only access**: every API route that returns personal data is scoped to the signed-in user by a guard;
  users can only read and change their own records. Cross-user access is covered by automated API tests.
- **Adults only**: accounts require age 18+ (enforced by the API), and records can only be saved
  after adult registration with consent.
- **Sessions**: short-lived access tokens (15 minutes) and rotating refresh tokens (30 days). Users can sign out
  of one device or of every device; signing out revokes the refresh token on the server.
- **Secrets stay on the server**: database credentials, signing keys and email keys live only on the API host;
  the web app holds no secrets.
- **On-device PIN lock** for sensitive records, and automatic re-lock after 5 minutes in the background.
- **Quick exit** button and urgent-help guidance (112) for users in unsafe situations.
- **Transport**: HTTPS only in production.

## User rights

- **Access and portability**: Profile → Download my data exports all of the user's records as JSON.
- **Erasure**: Profile → Delete account removes the account; profile and records are deleted with it.
- **Correction**: users can edit their profile and records at any time.

## Hosting and jurisdiction

Production data is stored in the sauti-api Postgres database. Record its hosting region here once confirmed.
Operators deploying their own instance choose their own region.

## Open items

- Confirm compliance with Tanzania's Personal Data Protection Act, 2022 (registration as a data controller,
  cross-border transfer conditions) with a qualified adviser.
- Configure a custom email provider so sign-up confirmation and password reset emails can be delivered.
- Add a check against known leaked passwords at sign-up.

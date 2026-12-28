#!/usr/bin/env bash
# Prepares the database and starts sign-in and the data API. Safe to run again: it only applies
# migrations that are missing. ADMIN_DB_URL must be a superuser connection to the target database.
set -euo pipefail
cd "$(dirname "$0")"
[ -f .env ] || { echo "Run: node selfhost/make-env.mjs dev" >&2; exit 1; }
set -a; . ./.env; set +a
profile=(); [ "$DB_HOST" = db ] && profile+=(--profile db); [ "$SMTP_HOST" = mail ] && profile+=(--profile dev)
if [ "$DB_HOST" = db ]; then
  docker compose "${profile[@]}" up -d --wait db 2>/dev/null || docker compose "${profile[@]}" up -d db
  : "${ADMIN_DB_URL:=postgres://postgres:$DB_ADMIN_PASSWORD@127.0.0.1:${DB_PUBLISH_PORT:-55632}/$DB_NAME}"
else
  : "${ADMIN_DB_URL:=postgres://127.0.0.1:$DB_PORT/$DB_NAME}"
fi
export PGOPTIONS="-c client_min_messages=warning"
sql() { psql "$ADMIN_DB_URL" -v ON_ERROR_STOP=1 -qAt "$@"; }
for _ in $(seq 30); do sql -c 'select 1' >/dev/null 2>&1 && break; sleep 1; done

sql -v api_password="$API_DB_PASSWORD" -v auth_password="$AUTH_DB_PASSWORD" -f sql/01_roles.sql >/dev/null
docker compose "${profile[@]}" up -d
echo "Waiting for the sign-in service to create its tables..."
for i in $(seq 60); do
  curl -fsS "http://127.0.0.1:${GATEWAY_PORT:-55621}/auth/v1/health" >/dev/null 2>&1 && break
  [ "$i" = 60 ] && { docker compose logs --tail 20 auth; exit 1; }
  sleep 1
done
sql -c 'GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role' -c 'GRANT EXECUTE ON FUNCTION auth.uid(), auth.role() TO anon, authenticated, service_role'

for f in ../supabase/migrations/*.sql; do
  v=$(basename "$f" | cut -d_ -f1)
  [ -n "$(sql -c "select 1 from app_meta.migrations where version='$v'")" ] && continue
  sql -1 -f "$f" -c "insert into app_meta.migrations(version) values ('$v')" >/dev/null
  echo "applied $(basename "$f")"
done
sql -c "notify pgrst, 'reload schema'"
echo "Backend ready at $PUBLIC_API_URL"

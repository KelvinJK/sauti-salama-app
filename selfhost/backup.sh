#!/usr/bin/env bash
# Nightly database backup, kept 14 days. `backup.sh --verify` also restores it into a temporary
# database and compares row counts, then removes that database.
set -euo pipefail
umask 077
cd "$(dirname "$0")"
set -a; . ./.env; set +a
dir=${BACKUP_DIR:-/var/backups/sauti-salama}
mkdir -p "$dir"
db() { docker compose --profile db exec -T db "$@"; }
file="$dir/$DB_NAME-$(date -u +%Y%m%dT%H%M%SZ).dump"
db pg_dump -U postgres -Fc "$DB_NAME" >"$file.part"
db pg_restore --list <"$file.part" >/dev/null
mv "$file.part" "$file"
find "$dir" -name "$DB_NAME-*.dump" -mtime +14 -delete
echo "saved $file ($(du -h "$file" | cut -f1))"

if [ "${1:-}" = --verify ]; then
  t="restore_check_$$"
  counts="select string_agg(format('%s.%s=%s', schemaname, relname, (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %I.%I', schemaname, relname), false, true, '')))[1]), ' ' order by schemaname, relname) from pg_stat_user_tables where schemaname in ('public','auth')"
  db createdb -U postgres "$t"
  trap 'db dropdb -U postgres --if-exists "$t"' EXIT
  db pg_restore -U postgres -d "$t" --exit-on-error <"$file"
  a=$(db psql -U postgres -d "$DB_NAME" -At -c "$counts"); b=$(db psql -U postgres -d "$t" -At -c "$counts")
  [ -n "$a" ] && [ "$a" = "$b" ] && echo "restore check passed: $(wc -w <<<"$a") tables match" || { echo "restore check FAILED" >&2; exit 1; }
fi

#!/usr/bin/env bash
# Runs on a Mac: copies the server's newest backup here, encrypted before it reaches the disk.
#   pull-backup.sh                  fetch the newest backup (skips one already here)
#   pull-backup.sh --decrypt FILE   write the plain backup to standard output, for pg_restore
# The passphrase is in the login Keychain, item "sauti-salama-backup".
set -euo pipefail
umask 077
export PATH="/opt/homebrew/opt/postgresql@18/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"
dir="$HOME/Backups/sauti-salama"
remote=/var/backups/sauti-salama
item=sauti-salama-backup
pass() { security find-generic-password -s "$item" -w; }
lock() { gpg --batch --quiet --pinentry-mode loopback --no-symkey-cache --passphrase-fd 3 --cipher-algo AES256 --symmetric --output "$1" 3< <(pass); }
unlock() { gpg --batch --quiet --pinentry-mode loopback --no-symkey-cache --passphrase-fd 3 --decrypt "$1" 3< <(pass); }
server() { ssh -o BatchMode=yes -o ConnectTimeout=15 mentora "$@" 2>/dev/null </dev/null; }

if [ "${1:-}" = --decrypt ]; then unlock "$2"; exit; fi
[ -n "$(pass)" ] || { echo "no passphrase in the Keychain" >&2; exit 1; }
mkdir -p "$dir"

# The network may need a moment after the Mac wakes.
for try in 1 2 3 4 5 6; do
  info=$(server "cd $remote && f=\$(ls -1t sauti_salama-*.dump | head -1) && echo \$f \$(( \$(date +%s) - \$(stat -c %Y \$f) )) \$(sha256sum \$f | cut -d' ' -f1)") && break
  [ "$try" = 6 ] && { echo "cannot reach the server" >&2; exit 1; }
  sleep 20
done
read -r name age sum <<<"$info"
[[ "$name" =~ ^sauti_salama-[0-9TZ]+\.dump$ ]] || { echo "unexpected backup name" >&2; exit 1; }
[ "$age" -lt 129600 ] || { echo "the server's newest backup is $((age / 3600)) hours old" >&2; exit 1; }

file="$dir/$name.gpg"
if [ -f "$file" ]; then
  echo "already have $name"
else
  trap 'rm -f "$file.part"' EXIT
  rm -f "$file.part"
  server "cat $remote/$name" | lock "$file.part"
  # Prove this copy opens, is identical to the server's, and is a readable database backup.
  [ "$(unlock "$file.part" | shasum -a 256 | cut -d' ' -f1)" = "$sum" ] || { echo "copy does not match the server" >&2; exit 1; }
  tables=$(unlock "$file.part" | pg_restore --list | grep -c "TABLE DATA")
  [ "$tables" -gt 0 ] || { echo "backup has no tables" >&2; exit 1; }
  mv "$file.part" "$file"
  echo "saved $name.gpg: matches the server, $tables tables"
fi
# Same 14 days as the server and the privacy page. Runs only after a good copy exists.
find "$dir" -name 'sauti_salama-*.dump.gpg' -mtime +13 ! -path "$file" -delete

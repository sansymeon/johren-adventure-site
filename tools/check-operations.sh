#!/bin/sh
# Check the local Johren operating environment.
# Prints presence only. Does not print secret values, and does not change files.
set -e
ROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

say() { printf '%s\n' "$1"; }
have() {
  if [ -e "$1" ]; then say "PRESENT  $1"; else say "MISSING  $1"; fi
}

say "Johren / Turbo Adventures local check"
say "Folder: $ROOT"
say "Branch: $(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo unknown)"
say "Commit: $(git rev-parse --short HEAD 2>/dev/null || echo unknown)"
if git status --porcelain 2>/dev/null | grep -q .; then
  say "Working tree: has local changes"
else
  say "Working tree: clean"
fi

say ""
say "Required private files"
have admin.secret
have artwork
have tools/postcard-studio/data
have tools/postcard-studio/data/registry.json
have tools/merchant-register/register.json

say ""
say "Merchant restoration"
if [ -f tools/puzzle-admin/backups/restore-journal.json ]; then
  say "BLOCKED  an unfinished restoration journal is present"
else
  say "CLEAR    no unfinished restoration journal"
fi

say ""
say "Public site files that must stay intact"
have site/data/merchants/merchants.json
have site/data/qr/destinations.json
have site/_redirects
have tools/publish-site.sh
have tools/start.sh

say ""
say "Tools"
if command -v python3 >/dev/null 2>&1; then say "PRESENT  python3"; else say "MISSING  python3"; fi
if command -v node >/dev/null 2>&1; then say "PRESENT  node"; else say "MISSING  node"; fi
if [ -x /usr/bin/netlify ]; then say "PRESENT  /usr/bin/netlify"; else say "MISSING  /usr/bin/netlify"; fi

say ""
say "Local servers"
if command -v ss >/dev/null 2>&1; then
  if ss -ltn | awk '{print $4}' | grep -q ':8765$'; then say "RUNNING  player site port 8765"; else say "STOPPED  player site port 8765"; fi
  if ss -ltn | awk '{print $4}' | grep -q ':8770$'; then say "RUNNING  admin port 8770"; else say "STOPPED  admin port 8770"; fi
  if ss -ltn | awk '{print $4}' | grep -q ':8791$'; then say "WARNING  old admin port 8791 is still running"; else say "CLEAR    old admin port 8791"; fi
else
  say "UNKNOWN  ss is not available, so ports were not checked"
fi

say ""
say "Secret values are not printed. If admin.secret is missing, start Admin once and store the password privately."

#!/bin/sh
# Publish the Turbo site folder only. Run from anywhere. Does not deploy artwork or tools.
#   tools/publish-site.sh --dry-run    run the safety checks and stop
#   tools/publish-site.sh              publish after the safety checks pass
set -e
ROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"
NETLIFY=/usr/bin/netlify
DRY_RUN=0
if [ "${1:-}" = "--dry-run" ]; then
  DRY_RUN=1
fi

echo "Running publish preflight..."
if ! python3 "$ROOT/tools/publish-preflight.py"; then
  echo "Publish stopped. The live site was not changed."
  exit 1
fi

if [ "$DRY_RUN" -eq 1 ]; then
  echo "Dry run finished. Nothing was published."
  exit 0
fi

if [ ! -x "$NETLIFY" ]; then
  echo "The Netlify CLI is not installed at /usr/bin/netlify. Install that copy and log in once. Then run this script again."
  exit 1
fi
echo "Optimizing merchant artwork..."
python3 "$ROOT/tools/optimize-merchant-art.py"
echo "Checking player data persistence before deploy..."
if ! node "$ROOT/tools/player-data/persistence-test.js"; then
  echo "Player data persistence test failed. Deploy stopped. See docs/player-data.md."
  exit 1
fi
echo "Repeating publish preflight after local preparation..."
if ! python3 "$ROOT/tools/publish-preflight.py"; then
  echo "Publish stopped. The live site was not changed."
  exit 1
fi
cd /tmp
exec "$NETLIFY" deploy --prod --no-build --site=71c8b581-dddf-4a87-9365-d84c37559d55 --dir="$ROOT/site"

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

if [ "${JOHREN_OPERATION_LOCK_HELD:-}" != "yes" ]; then
  exec python3 "$ROOT/tools/puzzle-admin/hold_operation_lock.py" --recover -- /bin/sh "$ROOT/tools/publish-site.sh" "$@"
fi

echo "Checking for an unfinished merchant restoration..."
if ! python3 "$ROOT/tools/puzzle-admin/restore-merchant-backup.py" --recover; then
  echo "Publish stopped. An unfinished restoration could not be recovered. The live site was not changed."
  exit 1
fi

echo "Running publish preflight..."
if ! python3 "$ROOT/tools/publish-preflight.py"; then
  echo "Publish stopped. The live site was not changed."
  exit 1
fi

echo "Checking player data persistence..."
if ! node "$ROOT/tools/player-data/persistence-test.js"; then
  echo "Player data persistence test failed. Deploy stopped. See docs/player-data.md."
  exit 1
fi
echo "Checking merchant puzzle rules..."
if ! node "$ROOT/tools/player-data/merchant-puzzle-test.js"; then
  echo "Merchant puzzle test failed. Deploy stopped. See docs/player-data.md."
  exit 1
fi

echo "Checking private merchant artwork and merchant rewards..."
guard=0
if [ "$DRY_RUN" -eq 1 ]; then
  PUBLISH_GUARD_REPORT_ONLY=yes python3 "$ROOT/tools/puzzle-admin/publish_guard.py" || guard=$?
else
  python3 "$ROOT/tools/puzzle-admin/publish_guard.py" || guard=$?
fi
if [ "$guard" -eq 1 ]; then
  echo "Publish stopped. Private merchant data must not be published. Nothing was sent."
  exit 1
fi
if [ "$guard" -ne 0 ]; then
  echo "Publish guard stopped the deploy (exit $guard). Nothing was sent."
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
echo "Repeating publish preflight after local preparation..."
if ! python3 "$ROOT/tools/publish-preflight.py"; then
  echo "Publish stopped. The live site was not changed."
  exit 1
fi
echo "Repeating the private-artwork check after local preparation..."
guard=0
python3 "$ROOT/tools/puzzle-admin/publish_guard.py" || guard=$?
if [ "$guard" -ne 0 ]; then
  echo "Publish guard stopped the deploy (exit $guard). Nothing was sent."
  exit 1
fi
cd /tmp
exec "$NETLIFY" deploy --prod --no-build --site=71c8b581-dddf-4a87-9365-d84c37559d55 --dir="$ROOT/site"
